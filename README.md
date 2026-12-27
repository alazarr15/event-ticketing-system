# Event Ticketing System

Full-stack event ticketing platform built with **Django + Django REST Framework**, **React + TypeScript**, **PostgreSQL**, and **Docker Compose**.

## Quick Start

```bash
cp .env.example .env
docker compose up --build
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000/api/v1/
- **OpenAPI Docs:** http://localhost:8000/api/docs/

### Seed Sample Data & Test Logins

```bash
docker compose exec backend python manage.py seed_demo
```

| Role | Email | Password |
| :--- | :--- | :--- |
| Organizer | `organizer@demo.com` | `Demo1234!` |
| Attendee | `attendee@demo.com` | `Demo1234!` |
| Door Staff | `door@demo.com` | `Demo1234!` |

### Running Automated Tests

```bash
docker compose exec backend pytest -v
```

Tests explicitly verify the three core invariants:
1. `apps/tests/test_no_overselling.py` — tickets are never oversold under concurrent/boundary purchases.
2. `apps/tests/test_single_use_ticket.py` — a ticket admits someone only once and returns clear refusal reasons.
3. `apps/tests/test_authorization.py` — strict role-based and object-level access control.

---

## Implementation Status

- **Backend API (Complete):**
  - `accounts`: Attendee registration (`RegisterSerializer`), JWT login/refresh/me, role-based permissions (`ORGANIZER`, `ATTENDEE`, `DOOR_STAFF`), and idempotent `seed_demo` command.
  - `events`: `EventViewSet` with annotated `checked_in_count` (counting `Ticket.Status.USED`), role-scoped queryset (drafts hidden from non-owners/unauthenticated), and `GET /api/v1/events/mine/`.
  - `orders`: Atomic `purchase_tickets()` with `select_for_update()` row locking, capacity checks, simulated payment failure persistence (`FAILED` order, HTTP `402`), `PAID` orders, and `Ticket.objects.bulk_create(...)` issuance (`201` / `409`).
  - `checkin`: Atomic `validate_and_checkin()` with `select_for_update()`, `TICKET_NOT_FOUND` / `ALREADY_CHECKED_IN` / `TICKET_CANCELLED` / `ADMITTED` decisions, `checked_in_at` / `checked_in_by` recording, and `CheckInLog` audit trail.
- **Automated Tests (Complete — 9 passing):**
  - `apps/tests/test_no_overselling.py`, `apps/tests/test_single_use_ticket.py`, and `apps/tests/test_authorization.py` all pass under `docker compose exec backend pytest -v`.
- **Frontend (Complete — builds cleanly):**
  - `AuthContext` session hydration and auth actions; `LoginPage` and `RegisterPage` with validation and role-based redirects.
  - `EventCatalogPage` with live availability and simulated checkout modal (`201` / `402` / `409` feedback); `MyTicketsPage` with `QRCodeSVG` rendering and status badges.
  - `OrganizerDashboard` with live event metrics and publish/unpublish toggles; `EventFormPage` for creating, editing (`?id=<event-id>`), and publishing events.
  - `DoorScannerPage` with manual ticket code validation, instant `ADMITTED` / `REJECTED` feedback banners, and recent scan history. *(Optional future enhancements: in-browser camera QR decoding package and loading guard in `RoleRoute.tsx`.)*

---

## Architecture & Key Decisions

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full ERD, concurrency strategy, and API contract.

- **Django 5.2 LTS + DRF** over Go/Gin: Mature ORM transactions (`select_for_update`), declarative DB `CheckConstraint`s, built-in migrations, and fast iteration for a 3-day delivery window.
- **Modular Django apps (`accounts`, `events`, `orders`, `checkin`)** with a thin **Service Layer (`services.py`)**: Keeps critical invariants (oversell prevention and atomic check-in) out of HTTP views and trivially unit-testable.
- **Database-level safety nets**: Row-level locking (`SELECT ... FOR UPDATE`) paired with PostgreSQL `CHECK (tickets_sold <= capacity)` guarantees zero overselling even if multiple requests arrive simultaneously.
- **Single-use check-in via atomic conditional update + audit log**: Checking in a ticket atomically transitions `status` from `VALID` to `USED` and records `checked_in_at`. Every scan attempt (allowed or refused) is logged in `CheckInLog`.
- **Stateless JWT Auth (`SimpleJWT`) + RBAC**: Clean separation of `ORGANIZER`, `ATTENDEE`, and `DOOR_STAFF` roles enforced on the backend via DRF permission classes and scoped querysets.

--
