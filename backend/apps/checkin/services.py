from dataclasses import dataclass
from django.db import transaction
from django.utils import timezone
from apps.checkin.models import CheckInLog
from apps.events.models import Event
from apps.orders.models import Ticket


@dataclass
class CheckInResult:
    allowed: bool
    reason: str
    ticket: Ticket | None = None


def validate_and_checkin(*, staff_user, code: str) -> CheckInResult:
    """
    Rule 2 (Single-Use Admission):
    Atomically lock the ticket row, verify status == VALID, transition to USED,
    record checked_in_at/checked_in_by, and log the decision in CheckInLog.
    """
    with transaction.atomic():
        ticket = (
            Ticket.objects.select_for_update()
            .select_related("event", "order")
            .filter(code=code)
            .first()
        )
        if ticket is None:
            CheckInLog.objects.create(
                ticket=None,
                submitted_code=code,
                scanned_by=staff_user,
                allowed=False,
                reason="TICKET_NOT_FOUND",
            )
            return CheckInResult(allowed=False, reason="TICKET_NOT_FOUND", ticket=None)

        if ticket.status == Ticket.Status.USED:
            CheckInLog.objects.create(
                ticket=ticket,
                submitted_code=code,
                scanned_by=staff_user,
                allowed=False,
                reason="ALREADY_CHECKED_IN",
            )
            return CheckInResult(allowed=False, reason="ALREADY_CHECKED_IN", ticket=ticket)

        if (
            ticket.status == Ticket.Status.CANCELLED
            or ticket.event.status != Event.Status.PUBLISHED
            or ticket.status != Ticket.Status.VALID
        ):
            CheckInLog.objects.create(
                ticket=ticket,
                submitted_code=code,
                scanned_by=staff_user,
                allowed=False,
                reason="TICKET_CANCELLED",
            )
            return CheckInResult(allowed=False, reason="TICKET_CANCELLED", ticket=ticket)

        ticket.status = Ticket.Status.USED
        ticket.checked_in_at = timezone.now()
        ticket.checked_in_by = staff_user
        ticket.save(update_fields=["status", "checked_in_at", "checked_in_by"])
        CheckInLog.objects.create(
            ticket=ticket,
            submitted_code=code,
            scanned_by=staff_user,
            allowed=True,
            reason="ADMITTED",
        )
        return CheckInResult(allowed=True, reason="ADMITTED", ticket=ticket)
