from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from events.models import CheckInAttempt, Event, Order, Ticket

User = get_user_model()


class Command(BaseCommand):
    help = "Idempotently seed sample accounts, events, orders, and tickets for GatePass."

    @transaction.atomic
    def handle(self, *args, **options):
        now = timezone.now()

        # 1. Sample users (one login per role + secondary accounts for isolation testing)
        organizer, _ = User.objects.get_or_create(
            email="organizer@gatepass.demo",
            defaults={
                "full_name": "Selam Bekele",
                "role": User.Role.ORGANIZER,
            },
        )
        organizer.set_password("DemoPass123!")
        organizer.role = User.Role.ORGANIZER
        organizer.save(update_fields=["password", "role"])

        organizer2, _ = User.objects.get_or_create(
            email="organizer2@gatepass.demo",
            defaults={
                "full_name": "Dawit Tesfaye",
                "role": User.Role.ORGANIZER,
            },
        )
        organizer2.set_password("DemoPass123!")
        organizer2.role = User.Role.ORGANIZER
        organizer2.save(update_fields=["password", "role"])

        attendee, _ = User.objects.get_or_create(
            email="attendee@gatepass.demo",
            defaults={
                "full_name": "Hana Girma",
                "role": User.Role.ATTENDEE,
            },
        )
        attendee.set_password("DemoPass123!")
        attendee.role = User.Role.ATTENDEE
        attendee.save(update_fields=["password", "role"])

        attendee2, _ = User.objects.get_or_create(
            email="attendee2@gatepass.demo",
            defaults={
                "full_name": "Yonas Alemu",
                "role": User.Role.ATTENDEE,
            },
        )
        attendee2.set_password("DemoPass123!")
        attendee2.role = User.Role.ATTENDEE
        attendee2.save(update_fields=["password", "role"])

        staff, _ = User.objects.get_or_create(
            email="staff@gatepass.demo",
            defaults={
                "full_name": "Abel Kebede",
                "role": User.Role.STAFF,
            },
        )
        staff.set_password("DemoPass123!")
        staff.role = User.Role.STAFF
        staff.save(update_fields=["password", "role"])

        # Only populate events/orders/tickets once to preserve user changes on container restart
        if Event.objects.exists():
            self.stdout.write(self.style.WARNING("Sample events already exist — skipping event/ticket seeding."))
            return

        # 2. Sample events
        tech_summit = Event.objects.create(
            organizer=organizer,
            title="Addis Cloud & AI Summit 2027",
            description=(
                "A full-day engineering conference covering distributed systems, PostgreSQL at scale, "
                "applied AI workflows, and real-world architectures built by East African engineering teams. "
                "Includes keynote sessions, live demos, and networking lunch."
            ),
            venue="Skylight Convention Hall, Bole",
            category=Event.Category.TECH,
            starts_at=now + timedelta(days=12, hours=2),
            ends_at=now + timedelta(days=12, hours=10),
            ticket_price=Decimal("1200.00"),
            currency="ETB",
            total_quantity=120,
            sold_quantity=3,
            status=Event.Status.PUBLISHED,
        )

        jazz_night = Event.objects.create(
            organizer=organizer,
            title="Ethio-Jazz Rooftop Sessions",
            description=(
                "An intimate twilight concert celebrating classic and contemporary Ethiopian jazz. "
                "Limited rooftop seating with acoustic performances and curated refreshments."
            ),
            venue="Hyatt Terrace, Meskel Square",
            category=Event.Category.MUSIC,
            starts_at=now + timedelta(days=5, hours=4),
            ends_at=now + timedelta(days=5, hours=8),
            ticket_price=Decimal("850.00"),
            currency="ETB",
            total_quantity=6,
            sold_quantity=4,
            status=Event.Status.PUBLISHED,
        )

        design_workshop = Event.objects.create(
            organizer=organizer,
            title="Product Design Systems Workshop",
            description=(
                "Hands-on workshop on building accessible component libraries, design tokens, "
                "and responsive layouts that scale cleanly across web and mobile apps."
            ),
            venue="Iceaddis Hub, Kazanchis",
            category=Event.Category.DESIGN,
            starts_at=now + timedelta(days=20, hours=1),
            ends_at=now + timedelta(days=20, hours=6),
            ticket_price=Decimal("450.00"),
            currency="ETB",
            total_quantity=40,
            sold_quantity=0,
            status=Event.Status.DRAFT,
        )

        founders_mixer = Event.objects.create(
            organizer=organizer2,
            title="Founders & Builders Coffee Mixer",
            description=(
                "Monthly morning meetup for startup founders, product builders, and technical leads "
                "to share lessons, demo prototypes, and connect over fresh Ethiopian coffee."
            ),
            venue="Tomoca Innovation Lounge, Piassa",
            category=Event.Category.BUSINESS,
            starts_at=now + timedelta(days=8, hours=1),
            ends_at=now + timedelta(days=8, hours=4),
            ticket_price=Decimal("0.00"),
            currency="ETB",
            total_quantity=50,
            sold_quantity=1,
            status=Event.Status.PUBLISHED,
        )

        # 3. Sample orders & deterministic demo tickets
        order_hana_tech = Order.objects.create(
            event=tech_summit,
            attendee=attendee,
            quantity=2,
            unit_price=tech_summit.ticket_price,
            total_amount=tech_summit.ticket_price * 2,
            currency="ETB",
            payment_status=Order.PaymentStatus.PAID,
            payment_reference="PAY-DEMO000101",
        )
        t_valid = Ticket.objects.create(
            order=order_hana_tech,
            event=tech_summit,
            owner=attendee,
            code="GP-DEMO-VALD-2626",
            status=Ticket.Status.VALID,
        )
        checked_at = now - timedelta(minutes=25)
        t_used = Ticket.objects.create(
            order=order_hana_tech,
            event=tech_summit,
            owner=attendee,
            code="GP-DEMO-USED-2626",
            status=Ticket.Status.USED,
            checked_in_at=checked_at,
            checked_in_by=staff,
        )

        order_yonas_tech = Order.objects.create(
            event=tech_summit,
            attendee=attendee2,
            quantity=1,
            unit_price=tech_summit.ticket_price,
            total_amount=tech_summit.ticket_price,
            currency="ETB",
            payment_status=Order.PaymentStatus.PAID,
            payment_reference="PAY-DEMO000102",
        )
        Ticket.objects.create(
            order=order_yonas_tech,
            event=tech_summit,
            owner=attendee2,
            code="GP-DEMO-YONS-2626",
            status=Ticket.Status.VALID,
        )

        order_hana_jazz = Order.objects.create(
            event=jazz_night,
            attendee=attendee,
            quantity=2,
            unit_price=jazz_night.ticket_price,
            total_amount=jazz_night.ticket_price * 2,
            currency="ETB",
            payment_status=Order.PaymentStatus.PAID,
            payment_reference="PAY-DEMO000103",
        )
        Ticket.objects.create(
            order=order_hana_jazz,
            event=jazz_night,
            owner=attendee,
            code="GP-DEMO-JAZZ-2626",
            status=Ticket.Status.VALID,
        )
        Ticket.objects.create(
            order=order_hana_jazz,
            event=jazz_night,
            owner=attendee,
            code="GP-DEMO-JAZZ-2627",
            status=Ticket.Status.VALID,
        )

        order_yonas_jazz = Order.objects.create(
            event=jazz_night,
            attendee=attendee2,
            quantity=2,
            unit_price=jazz_night.ticket_price,
            total_amount=jazz_night.ticket_price * 2,
            currency="ETB",
            payment_status=Order.PaymentStatus.PAID,
            payment_reference="PAY-DEMO000104",
        )
        Ticket.objects.create(
            order=order_yonas_jazz,
            event=jazz_night,
            owner=attendee2,
            code="GP-DEMO-ROOF-2626",
            status=Ticket.Status.VALID,
        )
        Ticket.objects.create(
            order=order_yonas_jazz,
            event=jazz_night,
            owner=attendee2,
            code="GP-DEMO-ROOF-2627",
            status=Ticket.Status.VALID,
        )

        order_hana_free = Order.objects.create(
            event=founders_mixer,
            attendee=attendee,
            quantity=1,
            unit_price=Decimal("0.00"),
            total_amount=Decimal("0.00"),
            currency="ETB",
            payment_status=Order.PaymentStatus.PAID,
            payment_reference="PAY-DEMO000105",
        )
        Ticket.objects.create(
            order=order_hana_free,
            event=founders_mixer,
            owner=attendee,
            code="GP-DEMO-FREE-2626",
            status=Ticket.Status.VALID,
        )

        # Sample failed order to demonstrate payment failure history
        Order.objects.create(
            event=tech_summit,
            attendee=attendee,
            quantity=1,
            unit_price=tech_summit.ticket_price,
            total_amount=tech_summit.ticket_price,
            currency="ETB",
            payment_status=Order.PaymentStatus.FAILED,
            payment_reference="PAY-DEMO000106",
            failure_reason="Payment declined by simulated gateway (insufficient funds or card declined).",
        )

        # Sample initial check-in attempt so staff history isn't blank
        CheckInAttempt.objects.create(
            staff=staff,
            event=tech_summit,
            ticket=t_used,
            submitted_code=t_used.code,
            result=CheckInAttempt.Result.ADMITTED,
            reason=f"Welcome in, {attendee.full_name}!",
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded 5 users, 4 events (3 published, 1 draft), 6 orders, and 8 tickets. "
                f"Try valid ticket {t_valid.code} or already-used {t_used.code}."
            )
        )
