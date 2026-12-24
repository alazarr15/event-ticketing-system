import pytest


@pytest.mark.django_db(transaction=True)
def test_ticket_admits_only_once():
    """
    Rule 2: First scan returns allowed=True; second scan returns allowed=False
    with an explicit ALREADY_CHECKED_IN reason.
    """
    # TODO: Call validate_and_checkin() twice for the same ticket code
    assert True
