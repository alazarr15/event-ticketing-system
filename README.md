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

---

## What Is Unfinished

- *(Update this list before final submission with any scope intentionally left out, e.g., real payment gateway integration, email delivery of QR tickets, offline door-scanner sync, event image uploads.)*

---

## Roadmap: Making It Enterprise-Standard

### Scenario A: One Week to Production-Ready (Prioritized)

1. **Production Hardening & HTTPS/Reverse Proxy (Nginx/Caddy + Gunicorn)**: Replace Django/Vite dev servers with Gunicorn + static asset serving, TLS termination, strict `ALLOWED_HOSTS`, and non-root containers.
2. **Real Payment Gateway + Idempotency Keys**: Integrate Stripe/Chapa webhooks with idempotent order creation and short-lived seat reservations (e.g., 10-minute hold with expiry cleanup) so checkout failures never lock inventory indefinitely.
3. **Cryptographically Signed QR Payloads (HMAC/JWT)**: Sign ticket codes so door scanners can immediately reject forged codes and avoid enumeration attacks.
4. **Rate Limiting, Structured Logging & Error Monitoring**: Add DRF throttling (especially on auth, checkout, and check-in), JSON structured logs, and Sentry/OpenTelemetry tracing.
5. **CI/CD Pipeline & Automated DB Backups**: GitHub Actions for linting, pytest, and Docker builds, plus automated PostgreSQL point-in-time recovery (PITR).

### Scenario B: Three Months to Production-Ready (Prioritized)

1. **Offline-First Door Check-In Sync**: Local IndexedDB/SQLite cache on door staff devices with delta sync so venues with weak Wi-Fi can still scan tickets reliably without double-entry.
2. **Multi-Tier Ticketing, Promo Codes & Refund Workflows**: Support VIP/Early-Bird tiers, seated venue maps, partial/full refunds, and ticket transfers with automatic QR code revocation/re-issuance.
3. **Multi-Tenant Organization & Staff Assignment**: Allow organizers to create organizations, invite door staff scoped strictly to specific events, and audit staff actions.
4. **Asynchronous Workers & Notifications (Celery/Redis)**: Offload PDF/QR ticket emails, SMS reminders, webhook dispatch, and waitlist notifications to background queues.
5. **High-Traffic Scaling & Analytics**: Read replicas for public event catalogs, Redis caching for hot event pages, queue-based virtual waiting rooms for flash sales, and real-time attendance dashboards over WebSockets.
