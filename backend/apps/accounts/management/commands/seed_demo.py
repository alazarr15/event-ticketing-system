from datetime import timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import User
from apps.events.models import Event


class Command(BaseCommand):
    help = "Seed idempotent demo users (Organizer, Attendee, Door Staff) and sample events."

    def handle(self, *args, **options):
        demo_users = [
            ("organizer@demo.com", "Demo1234!", "Demo", "Organizer", User.Role.ORGANIZER),
            ("attendee@demo.com", "Demo1234!", "Demo", "Attendee", User.Role.ATTENDEE),
            ("door@demo.com", "Demo1234!", "Demo", "DoorStaff", User.Role.DOOR_STAFF),
        ]

        users_by_role = {}
        for email, password, first_name, last_name, role in demo_users:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": email,
                    "first_name": first_name,
                    "last_name": last_name,
                    "role": role,
                },
            )
            if created:
                user.set_password(password)
                user.save(update_fields=["password"])
                self.stdout.write(self.style.SUCCESS(f"Created {role}: {email}"))
            else:
                self.stdout.write(f"Already exists: {email}")
            users_by_role[role] = user

        organizer = users_by_role[User.Role.ORGANIZER]
        now = timezone.now()

        demo_events = [
            {
                "title": "Addis Tech Summit 2026",
                "description": "Full-day engineering and startup conference.",
                "venue": "Skylight Hotel, Addis Ababa",
                "starts_at": now + timedelta(days=14),
                "capacity": 100,
                "price": Decimal("25.00"),
                "status": Event.Status.PUBLISHED,
            },
            {
                "title": "Jazz Night Live",
                "description": "Intimate evening performance with limited seating.",
                "venue": "Fendika Cultural Center",
                "starts_at": now + timedelta(days=21),
                "capacity": 20,
                "price": Decimal("15.00"),
                "status": Event.Status.PUBLISHED,
            },
            {
                "title": "Draft Workshop (Unpublished)",
                "description": "Internal draft event visible only to the organizer.",
                "venue": "Bole Hub",
                "starts_at": now + timedelta(days=30),
                "capacity": 50,
                "price": Decimal("10.00"),
                "status": Event.Status.DRAFT,
            },
        ]

        for event_data in demo_events:
            event, created = Event.objects.get_or_create(
                organizer=organizer,
                title=event_data["title"],
                defaults=event_data,
            )
            status_label = "Created" if created else "Already exists"
            self.stdout.write(f"{status_label} event: {event.title}")

        self.stdout.write(self.style.SUCCESS("Demo seed complete."))