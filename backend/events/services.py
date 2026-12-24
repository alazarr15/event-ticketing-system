from dataclasses import dataclass
from decimal import Decimal
import secrets
from typing import Literal

from django.db import transaction
from django.utils import timezone

from .models import CheckInAttempt, Event, Order, Ticket

# Unambiguous uppercase alphabet (omits O, 0, I, 1 for effortless manual entry at the door)
_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


class TicketingError(Exception):
    """Domain error with HTTP status and machine-readable code."""

    def __init__(self, message: str, code: str = "ERROR", status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code


def generate_ticket_code() -> str:
    """Generates a cryptographically random, human-readable ticket code (60 bits of entropy)."""
    groups = [
        "".join(secrets.choice(_CODE_ALPHABET) for _ in range(4))
        for _ in range(3)
    ]
    return f"GP-{'-'.join(groups)}"


def _generate_unique_ticket_code() -> str:
    for _ in range(10):
        candidate = generate_ticket_code()
        if not Ticket.objects.filter(code=candidate).exists():
            return candidate
    raise TicketingError("Could not allocate a unique ticket code. Please retry.", "CODE_COLLISION", 500)


def generate_payment_reference() -> str:
    token = "".join(secrets.choice(_CODE_ALPHABET) for _ in range(10))
    return f"PAY-{token}"


def _simulate_gateway(mode: Literal["success", "fail", "random"]) -> tuple[bool, str]:
    """Deterministic or randomized payment simulation for demo & testing."""
    if mode == "success":
        return True, ""
    if mode == "fail":
        return False, "Payment declined by simulated gateway (insufficient funds or card declined)."
    # random mode: 75% success, 25% failure
    if secrets.randbelow(4) == 0:
        return False, "Payment declined by simulated gateway (temporary issuer failure)."
    return True, ""


def purchase_tickets(
    *,
    attendee,
    event_id,
    quantity: int,
    simulate_payment: Literal["success", "fail", "random"] = "success",
    idempotency_key: str | None = None,
) -> Order:
    """Atomically purchase tickets for a published event without ever overselling.

    Guarantee:
    - Uses SELECT ... FOR UPDATE on the Event row inside transaction.atomic().
    - Re-checks status and remaining capacity under the lock.
    - Failed payments record a FAILED order, issue zero tickets, and consume zero capacity.
    - Database CHECK constraint (sold_quantity <= total_quantity) provides a final hard backstop.
    """
    if quantity < 1 or quantity > 10:
        raise TicketingError("You can purchase between 1 and 10 tickets per order.", "INVALID_QUANTITY", 400)

    cleaned_key = (idempotency_key or "").strip() or None

    with transaction.atomic():
        if cleaned_key:
            existing = (
                Order.objects.select_related("event")
                .prefetch_related("tickets")
                .filter(attendee=attendee, idempotency_key=cleaned_key)
                .first()
            )
            if existing:
                return existing

        try:
            event = Event.objects.select_for_update().get(pk=event_id)
        except Event.DoesNotExist as exc:
            raise TicketingError("Event not found.", "EVENT_NOT_FOUND", 404) from exc

        if event.status != Event.Status.PUBLISHED:
            raise TicketingError(
                "This event is not open for ticket sales.",
                "EVENT_NOT_PUBLISHED",
                400,
            )

        remaining = event.total_quantity - event.sold_quantity
        if remaining <= 0:
            raise TicketingError("Sorry, this event is sold out.", "SOLD_OUT", 409)

        if quantity > remaining:
            noun = "ticket" if remaining == 1 else "tickets"
            raise TicketingError(
                f"Only {remaining} {noun} remaining for this event.",
                "INSUFFICIENT_TICKETS",
                409,
            )

        unit_price = event.ticket_price
        total_amount = (unit_price * quantity).quantize(Decimal("0.01"))

        if total_amount == Decimal("0.00"):
            payment_ok, failure_reason = True, ""
        else:
            payment_ok, failure_reason = _simulate_gateway(simulate_payment)

        order = Order.objects.create(
            event=event,
            attendee=attendee,
            quantity=quantity,
            unit_price=unit_price,
            total_amount=total_amount,
            currency=event.currency,
            payment_status=Order.PaymentStatus.PAID if payment_ok else Order.PaymentStatus.FAILED,
            payment_reference=generate_payment_reference(),
            idempotency_key=cleaned_key,
            failure_reason=failure_reason,
        )

        if not payment_ok:
            return order

        # Reserve capacity and issue unique tickets atomically inside the same lock
        event.sold_quantity += quantity
        event.save(update_fields=["sold_quantity", "updated_at"])

        tickets_to_create = [
            Ticket(
                order=order,
                event=event,
                owner=attendee,
                code=_generate_unique_ticket_code(),
                status=Ticket.Status.VALID,
            )
            for _ in range(quantity)
        ]
        Ticket.objects.bulk_create(tickets_to_create)
        return order


@dataclass
class CheckInOutcome:
    admitted: bool
    result: str
    message: str
    http_status: int
    attempt: CheckInAttempt
    ticket: Ticket | None = None


def check_in_ticket(*, staff, raw_code: str, expected_event_id=None) -> CheckInOutcome:
    """Atomically verify and admit a single ticket exactly once.

    Guarantee:
    - Uses SELECT ... FOR UPDATE on the Ticket row inside transaction.atomic().
    - Performs a conditional UPDATE (... WHERE status='VALID') and verifies rowcount == 1.
    - Every attempt (admitted or refused) is persisted in CheckInAttempt for auditability.
    """
    normalized_code = (raw_code or "").strip().upper()
    if not normalized_code:
        raise TicketingError("Please scan a QR code or enter a ticket code.", "EMPTY_CODE", 400)

    expected_event = None
    if expected_event_id:
        expected_event = Event.objects.filter(pk=expected_event_id).first()
        if not expected_event:
            raise TicketingError("Selected event was not found.", "EVENT_NOT_FOUND", 404)

    with transaction.atomic():
        ticket = (
            Ticket.objects.select_for_update()
            .select_related("event", "owner", "checked_in_by")
            .filter(code=normalized_code)
            .first()
        )

        if ticket is None:
            message = f"No ticket matches code '{normalized_code}'. Do not admit."
            attempt = CheckInAttempt.objects.create(
                staff=staff,
                event=expected_event,
                ticket=None,
                submitted_code=normalized_code[:64],
                result=CheckInAttempt.Result.NOT_FOUND,
                reason=message,
            )
            return CheckInOutcome(
                admitted=False,
                result=CheckInAttempt.Result.NOT_FOUND,
                message=message,
                http_status=404,
                attempt=attempt,
                ticket=None,
            )

        if expected_event and ticket.event_id != expected_event.id:
            message = (
                f"Wrong event: this ticket is for '{ticket.event.title}', "
                f"not '{expected_event.title}'."
            )
            attempt = CheckInAttempt.objects.create(
                staff=staff,
                event=expected_event,
                ticket=ticket,
                submitted_code=normalized_code[:64],
                result=CheckInAttempt.Result.WRONG_EVENT,
                reason=message,
            )
            return CheckInOutcome(
                admitted=False,
                result=CheckInAttempt.Result.WRONG_EVENT,
                message=message,
                http_status=409,
                attempt=attempt,
                ticket=ticket,
            )

        if ticket.event.status == Event.Status.CANCELLED:
            message = f"Event '{ticket.event.title}' has been cancelled. Do not admit."
            attempt = CheckInAttempt.objects.create(
                staff=staff,
                event=ticket.event,
                ticket=ticket,
                submitted_code=normalized_code[:64],
                result=CheckInAttempt.Result.EVENT_CANCELLED,
                reason=message,
            )
            return CheckInOutcome(
                admitted=False,
                result=CheckInAttempt.Result.EVENT_CANCELLED,
                message=message,
                http_status=409,
                attempt=attempt,
                ticket=ticket,
            )

        if ticket.status == Ticket.Status.REVOKED:
            message = "This ticket has been revoked and is no longer valid."
            attempt = CheckInAttempt.objects.create(
                staff=staff,
                event=ticket.event,
                ticket=ticket,
                submitted_code=normalized_code[:64],
                result=CheckInAttempt.Result.REVOKED,
                reason=message,
            )
            return CheckInOutcome(
                admitted=False,
                result=CheckInAttempt.Result.REVOKED,
                message=message,
                http_status=409,
                attempt=attempt,
                ticket=ticket,
            )

        if ticket.status == Ticket.Status.USED:
            checked_time = (
                timezone.localtime(ticket.checked_in_at).strftime("%Y-%m-%d %H:%M")
                if ticket.checked_in_at
                else "earlier"
            )
            staff_name = ticket.checked_in_by.full_name if ticket.checked_in_by else "staff"
            message = f"Already used: checked in at {checked_time} by {staff_name}."
            attempt = CheckInAttempt.objects.create(
                staff=staff,
                event=ticket.event,
                ticket=ticket,
                submitted_code=normalized_code[:64],
                result=CheckInAttempt.Result.ALREADY_USED,
                reason=message,
            )
            return CheckInOutcome(
                admitted=False,
                result=CheckInAttempt.Result.ALREADY_USED,
                message=message,
                http_status=409,
                attempt=attempt,
                ticket=ticket,
            )

        now = timezone.now()
        updated_rows = Ticket.objects.filter(
            pk=ticket.pk,
            status=Ticket.Status.VALID,
        ).update(
            status=Ticket.Status.USED,
            checked_in_at=now,
            checked_in_by=staff,
        )

        if updated_rows != 1:
            message = "Already used: this ticket was just scanned at another gate."
            attempt = CheckInAttempt.objects.create(
                staff=staff,
                event=ticket.event,
                ticket=ticket,
                submitted_code=normalized_code[:64],
                result=CheckInAttempt.Result.ALREADY_USED,
                reason=message,
            )
            return CheckInOutcome(
                admitted=False,
                result=CheckInAttempt.Result.ALREADY_USED,
                message=message,
                http_status=409,
                attempt=attempt,
                ticket=ticket,
            )

        ticket.status = Ticket.Status.USED
        ticket.checked_in_at = now
        ticket.checked_in_by = staff

        message = f"Welcome in, {ticket.owner.full_name}!"
        attempt = CheckInAttempt.objects.create(
            staff=staff,
            event=ticket.event,
            ticket=ticket,
            submitted_code=normalized_code[:64],
            result=CheckInAttempt.Result.ADMITTED,
            reason=message,
        )
        return CheckInOutcome(
            admitted=True,
            result=CheckInAttempt.Result.ADMITTED,
            message=message,
            http_status=200,
            attempt=attempt,
            ticket=ticket,
        )
