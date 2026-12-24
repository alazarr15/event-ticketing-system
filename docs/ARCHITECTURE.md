# System Architecture

## 1. High-Level Overview

```
[ React + TypeScript (Vite) ]
            |  HTTP / JSON (JWT Bearer)
            v
[ Django 5.2 + DRF (API v1) ]
  ├── accounts  (Auth, Users, Roles, Permissions)
  ├── events    (Event CRUD, Publish lifecycle, Stats)
  ├── orders    (Simulated Payment, Atomic Reservation, Ticket Issuance)
  └── checkin   (QR/Code Verification, Atomic Admission, Audit Log)
            |  SQL (Transactions + Row Locks + Check Constraints)
            v
[ PostgreSQL 17 ]
```

## 2. Core Data Model (ERD Summary)

- **User (`accounts.User`)**: `id (UUID)`, `email (unique)`, `full_name`, `role (ORGANIZER | ATTENDEE | DOOR_STAFF)`
- **Event (`events.Event`)**: `id (UUID)`, `organizer -> User`, `title`, `description`, `venue`, `starts_at`, `price`, `capacity`, `tickets_sold`, `status (DRAFT | PUBLISHED)`
  - DB Constraints: `capacity > 0`, `tickets_sold >= 0`, `tickets_sold <= capacity`, `price >= 0`
- **Order (`orders.Order`)**: `id (UUID)`, `attendee -> User`, `event -> Event`, `quantity`, `total_amount`, `status (PENDING | PAID | FAILED)`, `created_at`
- **Ticket (`orders.Ticket`)**: `id (UUID)`, `order -> Order`, `event -> Event`, `attendee -> User`, `code (unique, indexed)`, `status (VALID | USED | CANCELLED)`, `checked_in_at`, `checked_in_by -> User`
- **CheckInLog (`checkin.CheckInLog`)**: `id (UUID)`, `ticket -> Ticket (nullable)`, `submitted_code`, `scanned_by -> User`, `allowed (bool)`, `reason`, `created_at`

## 3. Enforcing the Three Invariants

### Rule 1: Tickets Are Never Oversold
- Inside `apps/orders/services.py::purchase_tickets`:
  1. Open `transaction.atomic()`.
  2. Lock the target `Event` row using `Event.objects.select_for_update().get(pk=event_id, status=Event.Status.PUBLISHED)`.
  3. Verify `event.tickets_sold + quantity <= event.capacity`. If not, raise `InsufficientTicketsError` (HTTP `409 Conflict`).
  4. Run the simulated payment (`succeed` or `fail`).
  5. If payment fails, record `Order(status=FAILED)` and commit without modifying `tickets_sold` or issuing tickets.
  6. If payment succeeds, increment `event.tickets_sold` atomically, create `Order(status=PAID)`, and bulk-create `quantity` `Ticket` records with unique codes.
- **Defense in depth**: PostgreSQL `CheckConstraint(tickets_sold <= capacity)` prevents overselling even under raw SQL or bug regressions.

### Rule 2: A Ticket Gets Someone In Only Once
- Inside `apps/checkin/services.py::validate_and_checkin`:
  1. Open `transaction.atomic()`.
  2. Fetch the `Ticket` with `select_for_update()` (or perform an atomic conditional `UPDATE` where `status='VALID'`).
  3. Evaluate explicit refusal reasons in order:
     - Ticket code does not exist -> `REFUSED (TICKET_NOT_FOUND)`
     - Ticket order is not paid / ticket cancelled -> `REFUSED (TICKET_INVALID)`
     - Ticket already used -> `REFUSED (ALREADY_CHECKED_IN)` (return original `checked_in_at` timestamp)
     - Optional: event mismatch -> `REFUSED (WRONG_EVENT)`
  4. If valid, set `status = USED`, `checked_in_at = timezone.now()`, `checked_in_by = staff_user`, save, and write an `ALLOWED` entry to `CheckInLog`.

### Rule 3: People See and Change Only What They Are Allowed To
- **Organizer**: Can create/update/publish/view stats only for `Event` records where `event.organizer == request.user`. Cannot buy tickets as organizer (or restricted by role) and cannot view other organizers' draft events or sales stats.
- **Attendee**: Can browse `PUBLISHED` events, purchase tickets, and view only `Ticket` / `Order` records where `attendee == request.user`.
- **Door Staff**: Can submit ticket codes to the check-in endpoint and view recent scan logs. Cannot create events or access attendee orders.

## 4. API Contract (`/api/v1/`)

| Method | Endpoint | Role | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register/` | Public | Register attendee (or demo role) |
| `POST` | `/auth/login/` | Public | Obtain JWT access & refresh tokens |
| `GET` | `/auth/me/` | Authenticated | Current user profile & role |
| `GET` | `/events/` | Public / Auth | List published events |
| `POST` | `/events/` | Organizer | Create event (draft or published) |
| `PATCH` | `/events/{id}/` | Organizer (owner) | Update / publish event |
| `GET` | `/events/mine/` | Organizer | List own events with sold & checked-in counts |
| `POST` | `/orders/purchase/` | Attendee | Purchase tickets with simulated payment outcome |
| `GET` | `/tickets/mine/` | Attendee | List own tickets & QR payload codes |
| `POST` | `/checkin/scan/` | Door Staff | Validate & check in a ticket code |
