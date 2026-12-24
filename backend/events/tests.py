from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from decimal import Decimal
from unittest import skipUnless

from django.contrib.auth import get_user_model
from django.db import IntegrityError, close_old_connections, connection, transaction
from django.test import TransactionTestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from .models import CheckInAttempt, Event, Order, Ticket

User = get_user_model()


def _create_user(email: str, role: str, full_name: str = "Test User"):
    return User.objects.create_user(
        email=email,
        password="StrongPassword123!",
        full_name=full_name,
        role=role,
    )


def _create_event(organizer, **overrides):
    now = timezone.now()
    defaults = {
        "organizer": organizer,
        "title": "Sample Event",
        "description": "Event description",
        "venue": "Main Hall",
        "category": Event.Category.TECH,
        "starts_at": now + timedelta(days=5),
        "ends_at": now + timedelta(days=5, hours=3),
        "ticket_price": Decimal("500.00"),
        "currency": "ETB",
        "total_quantity": 5,
        "sold_quantity": 0,
        "status": Event.Status.PUBLISHED,
    }
    defaults.update(overrides)
    return Event.objects.create(**defaults)


def _auth_client(user) -> APIClient:
    client = APIClient()
    client.force_authenticate(user=user)
    return client


# ---------------------------------------------------------------------------
# Rule 1: Tickets are never oversold
# ---------------------------------------------------------------------------


class OversellProtectionTests(APITestCase):
    def setUp(self):
        self.organizer = _create_user("org@example.com", User.Role.ORGANIZER, "Org One")
        self.attendee = _create_user("buyer@example.com", User.Role.ATTENDEE, "Buyer One")
        self.event = _create_event(self.organizer, total_quantity=3, sold_quantity=0)
        self.client = _auth_client(self.attendee)

    def test_cannot_buy_more_than_remaining_capacity(self):
        url = reverse("event-purchase", args=[self.event.id])
        resp = self.client.post(url, {"quantity": 4, "simulate_payment": "success"}, format="json")
        self.assertEqual(resp.status_code, 409)
        self.assertEqual(resp.data["code"], "INSUFFICIENT_TICKETS")
        self.event.refresh_from_db()
        self.assertEqual(self.event.sold_quantity, 0)
        self.assertEqual(Ticket.objects.count(), 0)

    def test_cannot_buy_when_sold_out(self):
        url = reverse("event-purchase", args=[self.event.id])
        first = self.client.post(url, {"quantity": 3, "simulate_payment": "success"}, format="json")
        self.assertEqual(first.status_code, 201)

        second = self.client.post(url, {"quantity": 1, "simulate_payment": "success"}, format="json")
        self.assertEqual(second.status_code, 409)
        self.assertEqual(second.data["code"], "SOLD_OUT")
        self.event.refresh_from_db()
        self.assertEqual(self.event.sold_quantity, 3)
        self.assertEqual(Ticket.objects.count(), 3)

    def test_failed_payment_issues_no_tickets_and_consumes_no_capacity(self):
        url = reverse("event-purchase", args=[self.event.id])
        resp = self.client.post(url, {"quantity": 2, "simulate_payment": "fail"}, format="json")
        self.assertEqual(resp.status_code, 402)
        self.assertEqual(resp.data["code"], "PAYMENT_FAILED")
        self.assertEqual(Order.objects.filter(payment_status=Order.PaymentStatus.FAILED).count(), 1)
        self.assertEqual(Ticket.objects.count(), 0)
        self.event.refresh_from_db()
        self.assertEqual(self.event.sold_quantity, 0)

    def test_cannot_purchase_draft_event(self):
        draft = _create_event(self.organizer, status=Event.Status.DRAFT)
        url = reverse("event-purchase", args=[draft.id])
        resp = self.client.post(url, {"quantity": 1, "simulate_payment": "success"}, format="json")
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(resp.data["code"], "EVENT_NOT_PUBLISHED")

    def test_organizer_cannot_reduce_capacity_below_sold(self):
        self.client.post(
            reverse("event-purchase", args=[self.event.id]),
            {"quantity": 2, "simulate_payment": "success"},
            format="json",
        )
        org_client = _auth_client(self.organizer)
        resp = org_client.patch(
            reverse("organizer-event-detail", args=[self.event.id]),
            {"total_quantity": 1},
            format="json",
        )
        self.assertEqual(resp.status_code, 400)
        self.event.refresh_from_db()
        self.assertEqual(self.event.total_quantity, 3)

    def test_database_constraint_blocks_oversell_even_on_raw_update(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Event.objects.filter(pk=self.event.pk).update(sold_quantity=10)

    def test_idempotency_key_prevents_double_charge(self):
        url = reverse("event-purchase", args=[self.event.id])
        payload = {"quantity": 2, "simulate_payment": "success", "idempotency_key": "retry-key-123"}
        first = self.client.post(url, payload, format="json")
        second = self.client.post(url, payload, format="json")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 201)
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(Ticket.objects.count(), 2)
        self.event.refresh_from_db()
        self.assertEqual(self.event.sold_quantity, 2)


# ---------------------------------------------------------------------------
# Rule 2: A ticket gets someone in only once
# ---------------------------------------------------------------------------


class CheckInInvariantTests(APITestCase):
    def setUp(self):
        self.organizer = _create_user("org@example.com", User.Role.ORGANIZER, "Org One")
        self.attendee = _create_user("att@example.com", User.Role.ATTENDEE, "Hana Buyer")
        self.staff = _create_user("staff@example.com", User.Role.STAFF, "Abel Door")
        self.event = _create_event(self.organizer, title="Summit 2027", total_quantity=10)
        self.other_event = _create_event(self.organizer, title="Jazz Night", total_quantity=10)

        order = _auth_client(self.attendee).post(
            reverse("event-purchase", args=[self.event.id]),
            {"quantity": 1, "simulate_payment": "success"},
            format="json",
        )
        self.ticket_code = order.data["tickets"][0]["code"]
        self.staff_client = _auth_client(self.staff)

    def test_ticket_admits_once_and_refuses_second_scan(self):
        url = reverse("checkin")
        first = self.staff_client.post(url, {"code": self.ticket_code}, format="json")
        self.assertEqual(first.status_code, 200)
        self.assertTrue(first.data["admitted"])
        self.assertEqual(first.data["result"], "ADMITTED")

        # Second scan with whitespace and lowercase must still be refused
        second = self.staff_client.post(url, {"code": f"  {self.ticket_code.lower()}  "}, format="json")
        self.assertEqual(second.status_code, 409)
        self.assertFalse(second.data["admitted"])
        self.assertEqual(second.data["result"], "ALREADY_USED")
        self.assertIn("Already used", second.data["message"])

        self.assertEqual(CheckInAttempt.objects.count(), 2)
        ticket = Ticket.objects.get(code=self.ticket_code)
        self.assertEqual(ticket.status, Ticket.Status.USED)
        self.assertEqual(ticket.checked_in_by, self.staff)

    def test_unknown_ticket_code_is_refused(self):
        resp = self.staff_client.post(reverse("checkin"), {"code": "GP-FAKE-CODE-9999"}, format="json")
        self.assertEqual(resp.status_code, 404)
        self.assertFalse(resp.data["admitted"])
        self.assertEqual(resp.data["result"], "NOT_FOUND")

    def test_wrong_event_ticket_is_refused_when_gate_event_selected(self):
        resp = self.staff_client.post(
            reverse("checkin"),
            {"code": self.ticket_code, "event_id": str(self.other_event.id)},
            format="json",
        )
        self.assertEqual(resp.status_code, 409)
        self.assertFalse(resp.data["admitted"])
        self.assertEqual(resp.data["result"], "WRONG_EVENT")
        # Ticket must remain VALID for its real event
        self.assertEqual(Ticket.objects.get(code=self.ticket_code).status, Ticket.Status.VALID)

    def test_cancelled_event_revokes_tickets_and_refuses_entry(self):
        _auth_client(self.organizer).post(reverse("organizer-event-cancel", args=[self.event.id]))
        resp = self.staff_client.post(reverse("checkin"), {"code": self.ticket_code}, format="json")
        self.assertEqual(resp.status_code, 409)
        self.assertFalse(resp.data["admitted"])
        self.assertIn(resp.data["result"], {"EVENT_CANCELLED", "REVOKED"})


# ---------------------------------------------------------------------------
# Rule 3: People can see and change only what they are allowed to
# ---------------------------------------------------------------------------


class AccessControlTests(APITestCase):
    def setUp(self):
        self.org1 = _create_user("org1@example.com", User.Role.ORGANIZER, "Org One")
        self.org2 = _create_user("org2@example.com", User.Role.ORGANIZER, "Org Two")
        self.att1 = _create_user("att1@example.com", User.Role.ATTENDEE, "Attendee One")
        self.att2 = _create_user("att2@example.com", User.Role.ATTENDEE, "Attendee Two")
        self.staff = _create_user("staff@example.com", User.Role.STAFF, "Staff One")

        self.event1_pub = _create_event(self.org1, title="Org1 Published")
        self.event1_draft = _create_event(self.org1, title="Org1 Draft", status=Event.Status.DRAFT)
        self.event2_pub = _create_event(self.org2, title="Org2 Published")

        order1 = _auth_client(self.att1).post(
            reverse("event-purchase", args=[self.event1_pub.id]),
            {"quantity": 1, "simulate_payment": "success"},
            format="json",
        )
        self.att1_ticket_id = order1.data["tickets"][0]["id"]
        self.att1_ticket_code = order1.data["tickets"][0]["code"]

    def test_anonymous_sees_only_published_events_and_cannot_access_protected_routes(self):
        anon = APIClient()
        events_resp = anon.get(reverse("event-list"))
        self.assertEqual(events_resp.status_code, 200)
        titles = {e["title"] for e in events_resp.data}
        self.assertIn("Org1 Published", titles)
        self.assertNotIn("Org1 Draft", titles)

        self.assertEqual(anon.get(reverse("event-detail", args=[self.event1_draft.id])).status_code, 404)
        self.assertEqual(anon.get(reverse("ticket-list")).status_code, 401)
        self.assertEqual(anon.get(reverse("organizer-event-list")).status_code, 401)
        self.assertEqual(anon.post(reverse("checkin"), {"code": self.att1_ticket_code}).status_code, 401)

    def test_self_registration_ignores_privileged_role_injection(self):
        anon = APIClient()
        resp = anon.post(
            reverse("auth-register"),
            {
                "email": "Sneaky@Example.com",
                "full_name": "Sneaky User",
                "password": "StrongPassword123!",
                "role": "ORGANIZER",
            },
            format="json",
        )
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.data["user"]["role"], User.Role.ATTENDEE)
        user = User.objects.get(email="sneaky@example.com")
        self.assertEqual(user.role, User.Role.ATTENDEE)

    def test_attendee_cannot_see_another_attendees_ticket(self):
        att2_client = _auth_client(self.att2)
        list_resp = att2_client.get(reverse("ticket-list"))
        self.assertEqual(list_resp.status_code, 200)
        self.assertEqual(len(list_resp.data), 0)
        detail_resp = att2_client.get(reverse("ticket-detail", args=[self.att1_ticket_id]))
        self.assertEqual(detail_resp.status_code, 404)

    def test_attendee_cannot_manage_events_or_check_in(self):
        att_client = _auth_client(self.att1)
        self.assertEqual(att_client.get(reverse("organizer-event-list")).status_code, 403)
        self.assertEqual(att_client.get(reverse("organizer-overview")).status_code, 403)
        self.assertEqual(att_client.post(reverse("checkin"), {"code": self.att1_ticket_code}).status_code, 403)

    def test_organizer_cannot_view_or_modify_another_organizers_event(self):
        org2_client = _auth_client(self.org2)
        # List only shows own event
        list_resp = org2_client.get(reverse("organizer-event-list"))
        self.assertEqual(list_resp.status_code, 200)
        ids = {e["id"] for e in list_resp.data}
        self.assertIn(str(self.event2_pub.id), ids)
        self.assertNotIn(str(self.event1_pub.id), ids)

        # Direct object access/mutation must fail with 404
        self.assertEqual(org2_client.get(reverse("organizer-event-detail", args=[self.event1_pub.id])).status_code, 404)
        self.assertEqual(
            org2_client.patch(
                reverse("organizer-event-detail", args=[self.event1_pub.id]),
                {"title": "Hacked"},
                format="json",
            ).status_code,
            404,
        )
        self.assertEqual(org2_client.post(reverse("organizer-event-publish", args=[self.event1_draft.id])).status_code, 404)
        self.assertEqual(org2_client.post(reverse("organizer-event-cancel", args=[self.event1_pub.id])).status_code, 404)
        self.assertEqual(org2_client.get(reverse("organizer-event-attendees", args=[self.event1_pub.id])).status_code, 404)

    def test_organizer_cannot_check_in_or_purchase_tickets(self):
        org_client = _auth_client(self.org1)
        self.assertEqual(org_client.post(reverse("checkin"), {"code": self.att1_ticket_code}).status_code, 403)
        self.assertEqual(
            org_client.post(reverse("event-purchase", args=[self.event2_pub.id]), {"quantity": 1}, format="json").status_code,
            403,
        )

    def test_door_staff_cannot_manage_events_or_read_sales_revenue(self):
        staff_client = _auth_client(self.staff)
        self.assertEqual(staff_client.get(reverse("organizer-overview")).status_code, 403)
        self.assertEqual(staff_client.get(reverse("organizer-event-list")).status_code, 403)
        self.assertEqual(staff_client.get(reverse("organizer-event-attendees", args=[self.event1_pub.id])).status_code, 403)
        self.assertEqual(
            staff_client.post(reverse("event-purchase", args=[self.event1_pub.id]), {"quantity": 1}, format="json").status_code,
            403,
        )
        # Staff CAN list published events without revenue fields
        staff_events = staff_client.get(reverse("staff-event-list"))
        self.assertEqual(staff_events.status_code, 200)
        self.assertNotIn("revenue", staff_events.data[0])
        self.assertNotIn("sold_quantity", staff_events.data[0])


# ---------------------------------------------------------------------------
# PostgreSQL Concurrency Tests (real row-level locking under parallel load)
# ---------------------------------------------------------------------------


@skipUnless(connection.vendor == "postgresql", "Row-level locking concurrency tests require PostgreSQL")
class PostgresConcurrencyTests(TransactionTestCase):
    def setUp(self):
        self.organizer = _create_user("conc-org@example.com", User.Role.ORGANIZER, "Conc Org")
        self.event = _create_event(self.organizer, total_quantity=3, sold_quantity=0)
        self.buyers = [
            _create_user(f"buyer-{i}@example.com", User.Role.ATTENDEE, f"Buyer {i}")
            for i in range(8)
        ]
        self.staff_members = [
            _create_user(f"staff-{i}@example.com", User.Role.STAFF, f"Staff {i}")
            for i in range(6)
        ]

    def test_parallel_purchases_never_oversell(self):
        url = reverse("event-purchase", args=[self.event.id])

        def attempt_buy(buyer):
            close_old_connections()
            try:
                client = _auth_client(buyer)
                return client.post(url, {"quantity": 1, "simulate_payment": "success"}, format="json").status_code
            finally:
                close_old_connections()

        with ThreadPoolExecutor(max_workers=8) as pool:
            statuses = list(pool.map(attempt_buy, self.buyers))

        self.assertEqual(statuses.count(201), 3)
        self.assertEqual(statuses.count(409), 5)
        self.event.refresh_from_db()
        self.assertEqual(self.event.sold_quantity, 3)
        self.assertEqual(Ticket.objects.count(), 3)

    def test_parallel_check_ins_admit_only_once(self):
        buy_resp = _auth_client(self.buyers[0]).post(
            reverse("event-purchase", args=[self.event.id]),
            {"quantity": 1, "simulate_payment": "success"},
            format="json",
        )
        code = buy_resp.data["tickets"][0]["code"]
        url = reverse("checkin")

        def attempt_checkin(staff):
            close_old_connections()
            try:
                client = _auth_client(staff)
                return client.post(url, {"code": code}, format="json").status_code
            finally:
                close_old_connections()

        with ThreadPoolExecutor(max_workers=6) as pool:
            statuses = list(pool.map(attempt_checkin, self.staff_members))

        self.assertEqual(statuses.count(200), 1)
        self.assertEqual(statuses.count(409), 5)
        self.assertEqual(Ticket.objects.get(code=code).status, Ticket.Status.USED)
