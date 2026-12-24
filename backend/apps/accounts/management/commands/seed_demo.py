from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Seed sample organizer, attendee, door staff accounts and demo events."

    def handle(self, *args, **options):
        # TODO: Idempotently create demo users (organizer, attendee, door_staff),
        # 2-3 sample events, and sample tickets for immediate testing.
        self.stdout.write(self.style.SUCCESS("Seed command scaffold ready."))
