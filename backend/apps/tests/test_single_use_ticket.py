from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.accounts.models import User
from apps.checkin.models import CheckInLog
from apps.events.models import Event
from apps.orders.models import Ticket
from apps.orders.services import purchase_tickets


def _create_user(email: str, role: str) -> User:
    return User.objects.create_user(
        username=email,
        email=email,
        password="TestPassword123!",
        role=role,
    )


def _create_ticket(organizer: User, attendee: User) -> Ticket:
    event = Event.objects.create(
        organizer=organizer,
        title="Check-In Test Event",
        description="Single-use test",
        venue="Gate A",
        starts_at=timezone.now() + timedelta(days=3),
        price=Decimal("15.00"),
        capacity=10,
        status=Event.Status.PUBLISHED,
    )
    order = purchase_tickets(
        attendee=attendee,
        event_id=event.id,
        quantity=1,
        simulate_payment="succeed",
    )
    return Ticket.objects.get(order=order)


@pytest.mark.django_db(transaction=True)
def test_ticket_admits_only_once(api_client):
    """First scan returns 200 ADMITTED; second scan returns 409 ALREADY_CHECKED_IN, both logged."""
    organizer = _create_user("org-ci@test.local", User.Role.ORGANIZER)
    attendee = _create_user("att-ci@test.local", User.Role.ATTENDEE)
    staff = _create_user("door-ci@test.local", User.Role.DOOR_STAFF)
    ticket = _create_ticket(organizer, attendee)

    api_client.force_authenticate(user=staff)

    first = api_client.post(
        "/api/v1/checkin/scan/",
        {"code": ticket.code},
        format="json",
        HTTP_HOST="localhost",
    )
    ticket.refresh_from_db()
    assert first.status_code == 200
    assert first.json()["allowed"] is True
    assert first.json()["reason"] == "ADMITTED"
    assert ticket.status == Ticket.Status.USED
    assert ticket.checked_in_at is not None
    assert ticket.checked_in_by == staff

    second = api_client.post(
        "/api/v1/checkin/scan/",
        {"code": ticket.code},
        format="json",
        HTTP_HOST="localhost",
    )
    assert second.status_code == 409
    assert second.json()["allowed"] is False
    assert second.json()["reason"] == "ALREADY_CHECKED_IN"

    logs = list(
        CheckInLog.objects.filter(ticket=ticket)
        .order_by("created_at")
        .values_list("allowed", "reason", "scanned_by_id")
    )
    assert logs == [
        (True, "ADMITTED", staff.id),
        (False, "ALREADY_CHECKED_IN", staff.id),
    ]


@pytest.mark.django_db
def test_unknown_ticket_code_returns_409_and_logs(api_client):
    """Scanning a non-existent ticket code returns 409 TICKET_NOT_FOUND and writes CheckInLog."""
    staff = _create_user("door-miss@test.local", User.Role.DOOR_STAFF)
    unknown_code = "TKT-UNKNOWN-CODE-999"
    api_client.force_authenticate(user=staff)

    resp = api_client.post(
        "/api/v1/checkin/scan/",
        {"code": unknown_code},
        format="json",
        HTTP_HOST="localhost",
    )
    assert resp.status_code == 409
    assert resp.json()["allowed"] is False
    assert resp.json()["reason"] == "TICKET_NOT_FOUND"

    log = CheckInLog.objects.get(submitted_code=unknown_code)
    assert log.ticket is None
    assert log.allowed is False
    assert log.reason == "TICKET_NOT_FOUND"
    assert log.scanned_by == staff


@pytest.mark.django_db
def test_cancelled_ticket_returns_409_and_logs(api_client):
    """Scanning a CANCELLED ticket returns 409 TICKET_CANCELLED and writes CheckInLog."""
    organizer = _create_user("org-can@test.local", User.Role.ORGANIZER)
    attendee = _create_user("att-can@test.local", User.Role.ATTENDEE)
    staff = _create_user("door-can@test.local", User.Role.DOOR_STAFF)
    ticket = _create_ticket(organizer, attendee)
    ticket.status = Ticket.Status.CANCELLED
    ticket.save(update_fields=["status"])

    api_client.force_authenticate(user=staff)
    resp = api_client.post(
        "/api/v1/checkin/scan/",
        {"code": ticket.code},
        format="json",
        HTTP_HOST="localhost",
    )
    assert resp.status_code == 409
    assert resp.json()["allowed"] is False
    assert resp.json()["reason"] == "TICKET_CANCELLED"

    log = CheckInLog.objects.get(ticket=ticket)
    assert log.allowed is False
    assert log.reason == "TICKET_CANCELLED"
    assert log.scanned_by == staff
