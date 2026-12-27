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


---

## What Is Unfinished

All core requirements, role flows, and invariant tests are complete. The following items were intentionally scoped out for this delivery:

- **In-browser camera QR scanning:** `DoorScannerPage` currently supports fast manual/USB-scanner code entry; integrating a live webcam QR decoder (e.g., `html5-qrcode`) is left as a next step.
- **Route-level loading guard:** `RoleRoute.tsx` can be enhanced with a dedicated loading skeleton while `AuthContext` hydrates on hard refresh.
- **Email/PDF ticket delivery:** Tickets are viewed in-app on `MyTicketsPage` rather than emailed as PDFs.
- **Real payment gateway & webhook handling:** Payments are simulated (`succeed` / `fail`) as specified in the brief.

---

## Production Readiness Roadmap

### Scenario 1: One Week to Make It Production-Ready (Prioritized)

1. **Real Payment Gateway + Idempotency Keys (Stripe / Telebirr / Chapa)** — Replace simulated payments with a webhook-verified payment flow and idempotent order keys so network retries never double-charge or double-issue tickets.
2. **Production WSGI/ASGI Server, HTTPS & Secret Management** — Switch from Django's dev server to Gunicorn/Uvicorn behind Nginx with TLS, `DJANGO_DEBUG=False`, strict `ALLOWED_HOSTS`/CORS, and managed secrets.
3. **Rate Limiting & Security Hardening** — Add DRF throttling on `/auth/login/`, `/orders/`, and `/checkin/scan/` to prevent brute-force credential stuffing, ticket-code guessing, and bot scalping.
4. **Transactional Email + Signed QR Payloads** — Send ticket confirmation emails via an async queue (Celery/Redis) and HMAC-sign QR payloads so codes cannot be forged or enumerated.
5. **Automated Backups, Logging & Health Monitoring** — Enable automated PostgreSQL point-in-time backups, structured JSON logging, and Sentry error tracking for immediate incident visibility.
6. **Camera QR Scanner & Mobile Gate Polish** — Add in-browser camera QR decoding on `DoorScannerPage` so door staff can scan directly from phones without external hardware.

### Scenario 2: Three Months to Make It Enterprise-Standard (Prioritized)

1. **High-Concurrency Checkout Queue & Temporary Seat Holds** — Introduce Redis-backed temporary ticket reservations (e.g., 10-minute checkout holds) and read replicas to handle viral flash sales without database lock contention.
2. **Offline-First Door Check-In Sync** — Build a PWA/offline cache for `DoorScannerPage` with conflict-resilient background sync so venue gates keep moving even when venue Wi-Fi drops.
3. **Multi-Tier Ticketing, Promo Codes & Refunds** — Support VIP/Early-Bird/General tiers, discount codes, partial/full refunds, and ticket transfers between attendees with full financial audit trails.
4. **Multi-Tenant Organizations & Granular RBAC** — Allow companies to manage multiple organizers, assign door staff to specific events only, and enforce per-event scoping.
5. **Real-Time Analytics & Live Gate Telemetry** — Add WebSocket/SSE dashboards for organizers showing live check-in velocity, peak entry times, revenue breakdowns, and CSV/accounting exports.
6. **CI/CD Pipeline, Load Testing & Observability** — Automate linting, `pytest`, Docker image builds, zero-downtime blue/green deployments, Locust/k6 load tests, and OpenTelemetry metrics/tracing.