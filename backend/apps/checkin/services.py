from dataclasses import dataclass
from django.db import transaction
from django.utils import timezone
from apps.checkin.models import CheckInLog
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
        # TODO: Lock Ticket with select_for_update(), return explicit refusal reasons
        # (TICKET_NOT_FOUND, ALREADY_CHECKED_IN, TICKET_CANCELLED), or admit once.
        raise NotImplementedError("Implement atomic single-use ticket check-in")
