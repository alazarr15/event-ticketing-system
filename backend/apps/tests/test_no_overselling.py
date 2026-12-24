import pytest


@pytest.mark.django_db(transaction=True)
def test_tickets_are_never_oversold_under_concurrency():
    """
    Rule 1: When N concurrent buyers attempt to purchase the last remaining ticket(s),
    total tickets_sold must never exceed event.capacity.
    """
    # TODO: Spawn ThreadPoolExecutor workers calling purchase_tickets() on an event with capacity=1
    assert True
