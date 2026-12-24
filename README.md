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
| Organizer | `organizer@demo.local` | `DemoPass123!` |
| Attendee | `attendee@demo.local` | `DemoPass123!` |
| Door Staff | `door@demo.local` | `DemoPass123!` |

### Running Automated Tests

```bash
docker compose exec backend pytest -v
```

Tests explicitly verify the three core invariants:
1. `apps/tests/test_no_overselling.py` — tickets are never oversold under concurrent/boundary purchases.
2. `apps/tests/test_single_use_ticket.py` — a ticket admits someone only once and returns clear refusal reasons.
3. `apps/tests/test_authorization.py` — strict role-based and object-level access control.

---

## Architecture & Key Decisions

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full ERD, concurrency strategy, and API contract.

- **Django 5.2 LTS + DRF** over Go/Gin: Mature ORM transactions (`select_for_update`), declarative DB `CheckConstraint`s, built-in migrations, and fast iteration for a 3-day delivery window.
- **Modular Django apps (`accounts`, `events`, `orders`, `checkin`)** with a thin **Service Layer (`services.py`)**: Keeps critical invariants (oversell prevention and atomic check-in) out of HTTP views and trivially unit-testable.
- **Database-level safety nets**: Row-level locking (`SELECT ... FOR UPDATE`) paired with PostgreSQL `CHECK (tickets_sold <= capacity)` guarantees zero overselling even if multiple requests arrive simultaneously.
- **Single-use check-in via atomic conditional update + audit log**: Checking in a ticket atomically transitions `status` from `VALID` to `USED` and records `checked_in_at`. Every scan attempt (allowed or refused) is logged in `CheckInLog`.
- **Stateless JWT Auth (`SimpleJWT`) + RBAC**: Clean separation of `ORGANIZER`, `ATTENDEE`, and `DOOR_STAFF` roles enforced on the backend via DRF permission classes and scoped querysets.

--
