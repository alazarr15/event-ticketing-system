from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from decimal import Decimal
from threading import Barrier

import pytest
from django.db import connections
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.events.models import Event
from apps.orders.models import Order, Ticket


def _create_user(email: str, role: str) -> User:
    return User.objects.create_user(
        username=email,
        email=email,
        password="TestPassword123!",
        role=role,
    )


def _create_published_event(organizer: User, capacity: int = 5) -> Event:
    return Event.objects.create(
        organizer=organizer,
        title="Concurrent Test Event",
        description="Stress test event",
        venue="Main Hall",
        starts_at=timezone.now() + timedelta(days=7),
        price=Decimal("20.00"),
        capacity=capacity,
        status=Event.Status.PUBLISHED,
    )


@pytest.mark.django_db(transaction=True)
def test_tickets_are_never_oversold_under_concurrency():
    """
    Rule 1: When 10 concurrent buyers attempt to purchase 1 ticket each
    for an event with capacity=5, exactly 5 succeed (201), 5 get 409,
    and event.tickets_sold == 5.
    """
    organizer = _create_user("org-race@test.local", User.Role.ORGANIZER)
    event = _create_published_event(organizer, capacity=5)
    buyers = [
        _create_user(f"buyer-{i}@test.local", User.Role.ATTENDEE)
        for i in range(10)
    ]

    barrier = Barrier(len(buyers))

    def attempt_purchase(buyer: User) -> int:
        try:
            client = APIClient()
            client.force_authenticate(user=buyer)
            barrier.wait(timeout=10)
            resp = client.post(
                "/api/v1/orders/purchase/",
                {
                    "event_id": str(event.id),
                    "quantity": 1,
                    "simulate_payment": "succeed",
                },
                format="json",
                HTTP_HOST="localhost",
            )
            return resp.status_code
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=10) as pool:
        statuses = list(pool.map(attempt_purchase, buyers))

    event.refresh_from_db()
    assert statuses.count(201) == 5, f"Expected 5 successes, got statuses={statuses}"
    assert statuses.count(409) == 5, f"Expected 5 conflicts, got statuses={statuses}"
    assert event.tickets_sold == 5
    assert Order.objects.filter(event=event, status=Order.Status.PAID).count() == 5
    assert Ticket.objects.filter(event=event).count() == 5


@pytest.mark.django_db
def test_failed_payment_leaves_inventory_untouched(api_client):
    """simulate_payment='fail' returns 402, persists FAILED order, and issues no tickets."""
    organizer = _create_user("org-fail@test.local", User.Role.ORGANIZER)
    attendee = _create_user("buyer-fail@test.local", User.Role.ATTENDEE)
    event = _create_published_event(organizer, capacity=3)

    api_client.force_authenticate(user=attendee)
    resp = api_client.post(
        "/api/v1/orders/purchase/",
        {
            "event_id": str(event.id),
            "quantity": 2,
            "simulate_payment": "fail",
        },
        format="json",
        HTTP_HOST="localhost",
    )

    event.refresh_from_db()
    assert resp.status_code == 402
    assert event.tickets_sold == 0
    assert Order.objects.filter(event=event, status=Order.Status.FAILED).count() == 1
    assert Order.objects.filter(event=event, status=Order.Status.PAID).count() == 0
    assert Ticket.objects.filter(event=event).count() == 0
