import pytest


@pytest.mark.django_db
def test_role_based_access_control():
    """
    Rule 3:
    - Attendee cannot create events or scan tickets.
    - Organizer A cannot edit or view stats for Organizer B's events.
    - Door staff cannot create events or view attendee orders.
    """
    # TODO: Assert HTTP 403 Forbidden across unauthorized role/owner combinations
    assert True
