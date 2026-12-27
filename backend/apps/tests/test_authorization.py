from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.accounts.models import User
from apps.events.models import Event


def _create_user(email: str, role: str) -> User:
    return User.objects.create_user(
        username=email,
        email=email,
        password="TestPassword123!",
        role=role,
    )


def _event_payload(title: str = "New Event") -> dict:
    return {
        "title": title,
        "description": "Created in authz test",
        "venue": "Test Venue",
        "starts_at": (timezone.now() + timedelta(days=10)).isoformat(),
        "price": "25.00",
        "capacity": 50,
        "status": Event.Status.PUBLISHED,
    }


def _create_event(organizer: User, title: str, status: str) -> Event:
    return Event.objects.create(
        organizer=organizer,
        title=title,
        description="Owned event",
        venue="Hall B",
        starts_at=timezone.now() + timedelta(days=10),
        price=Decimal("25.00"),
        capacity=50,
        status=status,
    )


@pytest.mark.django_db
def test_attendee_cannot_create_events_or_scan_tickets(api_client):
    attendee = _create_user("att-rbac@test.local", User.Role.ATTENDEE)
    api_client.force_authenticate(user=attendee)

    create_resp = api_client.post(
        "/api/v1/events/",
        _event_payload(),
        format="json",
        HTTP_HOST="localhost",
    )
    assert create_resp.status_code == 403

    mine_resp = api_client.get("/api/v1/events/mine/", HTTP_HOST="localhost")
    assert mine_resp.status_code == 403

    scan_resp = api_client.post(
        "/api/v1/checkin/scan/",
        {"code": "TKT-FAKE123"},
        format="json",
        HTTP_HOST="localhost",
    )
    assert scan_resp.status_code == 403


@pytest.mark.django_db
def test_door_staff_cannot_create_events_buy_or_view_tickets(api_client):
    organizer = _create_user("org-door@test.local", User.Role.ORGANIZER)
    staff = _create_user("door-rbac@test.local", User.Role.DOOR_STAFF)
    event = _create_event(organizer, "Public Event", Event.Status.PUBLISHED)

    api_client.force_authenticate(user=staff)

    create_resp = api_client.post(
        "/api/v1/events/",
        _event_payload(),
        format="json",
        HTTP_HOST="localhost",
    )
    assert create_resp.status_code == 403

    buy_resp = api_client.post(
        "/api/v1/orders/purchase/",
        {"event_id": str(event.id), "quantity": 1, "simulate_payment": "succeed"},
        format="json",
        HTTP_HOST="localhost",
    )
    assert buy_resp.status_code == 403

    tickets_resp = api_client.get("/api/v1/tickets/mine/", HTTP_HOST="localhost")
    assert tickets_resp.status_code == 403


@pytest.mark.django_db
def test_organizer_cannot_modify_other_organizers_events_or_see_their_drafts(api_client):
    org_a = _create_user("org-a@test.local", User.Role.ORGANIZER)
    org_b = _create_user("org-b@test.local", User.Role.ORGANIZER)

    b_pub = _create_event(org_b, "Org B Published", Event.Status.PUBLISHED)
    b_draft = _create_event(org_b, "Org B Draft", Event.Status.DRAFT)
    a_draft = _create_event(org_a, "Org A Draft", Event.Status.DRAFT)

    api_client.force_authenticate(user=org_a)

    # Organizer A cannot edit or delete Organizer B's published event.
    patch_resp = api_client.patch(
        f"/api/v1/events/{b_pub.id}/",
        {"title": "Hijacked"},
        format="json",
        HTTP_HOST="localhost",
    )
    assert patch_resp.status_code == 403

    delete_resp = api_client.delete(
        f"/api/v1/events/{b_pub.id}/",
        HTTP_HOST="localhost",
    )
    assert delete_resp.status_code == 403

    # Organizer A cannot see Organizer B's draft in list, /mine/, or detail.
    list_resp = api_client.get("/api/v1/events/", HTTP_HOST="localhost")
    assert list_resp.status_code == 200
    list_titles = {item["title"] for item in list_resp.json()}
    assert "Org B Published" in list_titles
    assert "Org A Draft" in list_titles
    assert "Org B Draft" not in list_titles

    mine_resp = api_client.get("/api/v1/events/mine/", HTTP_HOST="localhost")
    assert mine_resp.status_code == 200
    mine_ids = {item["id"] for item in mine_resp.json()}
    assert mine_ids == {str(a_draft.id)}

    draft_detail_resp = api_client.get(
        f"/api/v1/events/{b_draft.id}/",
        HTTP_HOST="localhost",
    )
    assert draft_detail_resp.status_code == 404

    # Organizer A cannot purchase or scan tickets.
    buy_resp = api_client.post(
        "/api/v1/orders/purchase/",
        {"event_id": str(b_pub.id), "quantity": 1, "simulate_payment": "succeed"},
        format="json",
        HTTP_HOST="localhost",
    )
    assert buy_resp.status_code == 403

    scan_resp = api_client.post(
        "/api/v1/checkin/scan/",
        {"code": "TKT-FAKE123"},
        format="json",
        HTTP_HOST="localhost",
    )
    assert scan_resp.status_code == 403


@pytest.mark.django_db
def test_unauthenticated_only_sees_published_events(api_client):
    organizer = _create_user("org-pub@test.local", User.Role.ORGANIZER)
    _create_event(organizer, "Visible Published", Event.Status.PUBLISHED)
    draft = _create_event(organizer, "Hidden Draft", Event.Status.DRAFT)

    list_resp = api_client.get("/api/v1/events/", HTTP_HOST="localhost")
    assert list_resp.status_code == 200
    titles = {item["title"] for item in list_resp.json()}
    assert titles == {"Visible Published"}

    assert api_client.get(f"/api/v1/events/{draft.id}/", HTTP_HOST="localhost").status_code == 404
    assert api_client.get("/api/v1/events/mine/", HTTP_HOST="localhost").status_code == 401
    assert api_client.get("/api/v1/tickets/mine/", HTTP_HOST="localhost").status_code == 401
    assert api_client.post("/api/v1/checkin/scan/", {"code": "X"}, format="json", HTTP_HOST="localhost").status_code == 401
