from django.db import transaction
from apps.events.models import Event
from apps.orders.models import Order, Ticket


class InsufficientTicketsError(Exception):
    pass


class PaymentFailedError(Exception):
    pass


def purchase_tickets(*, attendee, event_id, quantity: int, simulate_payment: str = "succeed") -> Order:
    """
    Rule 1 (Never Oversell):
    1. Lock Event row with select_for_update() inside transaction.atomic().
    2. Confirm event is PUBLISHED and tickets_sold + quantity <= capacity.
    3. Simulate payment ('succeed' or 'fail').
    4. If failed: persist FAILED order, do NOT increment tickets_sold or create tickets.
    5. If succeeded: increment tickets_sold, persist PAID order, bulk_create Ticket rows.
    """
    payment_failed = False
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        if event.status != Event.Status.PUBLISHED:
            raise Event.DoesNotExist("Event is not published.")
        if event.tickets_sold + quantity > event.capacity:
            raise InsufficientTicketsError("Not enough tickets remaining.")

        total_amount = event.price * quantity
        if simulate_payment == "fail":
            Order.objects.create(
                attendee=attendee,
                event=event,
                quantity=quantity,
                total_amount=total_amount,
                status=Order.Status.FAILED,
            )
            payment_failed = True
        else:
            # TODO: Complete PAID Order creation and Ticket issuance.
            raise NotImplementedError("Implement atomic ticket purchase flow")

    if payment_failed:
        raise PaymentFailedError("Simulated payment failed.")
