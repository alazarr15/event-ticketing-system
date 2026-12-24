import type { CheckInResult, EventStatus, PaymentStatus, TicketStatus, UserRole } from "../types";

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const styles: Record<EventStatus, string> = {
    PUBLISHED: "bg-emerald-50 text-emerald-800 border-emerald-200",
    DRAFT: "bg-amber-50 text-amber-800 border-amber-200",
    CANCELLED: "bg-rose-50 text-rose-800 border-rose-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {status === "PUBLISHED" ? "Published" : status === "DRAFT" ? "Draft" : "Cancelled"}
    </span>
  );
}

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const styles: Record<TicketStatus, string> = {
    VALID: "bg-emerald-50 text-emerald-800 border-emerald-200",
    USED: "bg-stone-100 text-stone-700 border-stone-200",
    REVOKED: "bg-rose-50 text-rose-800 border-rose-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {status === "VALID" ? "Valid" : status === "USED" ? "Checked In" : "Revoked"}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles: Record<PaymentStatus, string> = {
    PAID: "bg-emerald-50 text-emerald-800 border-emerald-200",
    FAILED: "bg-rose-50 text-rose-800 border-rose-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {status === "PAID" ? "Paid" : "Failed"}
    </span>
  );
}

export function CheckInResultBadge({ result }: { result: CheckInResult }) {
  const map: Record<CheckInResult, { label: string; style: string }> = {
    ADMITTED: { label: "Admitted", style: "bg-emerald-50 text-emerald-800 border-emerald-200" },
    ALREADY_USED: { label: "Already Used", style: "bg-rose-50 text-rose-800 border-rose-200" },
    NOT_FOUND: { label: "Not Found", style: "bg-rose-50 text-rose-800 border-rose-200" },
    WRONG_EVENT: { label: "Wrong Event", style: "bg-amber-50 text-amber-800 border-amber-200" },
    REVOKED: { label: "Revoked", style: "bg-rose-50 text-rose-800 border-rose-200" },
    EVENT_CANCELLED: { label: "Cancelled", style: "bg-rose-50 text-rose-800 border-rose-200" },
  };
  const info = map[result];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.style}`}>
      {info.label}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const map: Record<UserRole, { label: string; style: string }> = {
    ORGANIZER: { label: "Organizer", style: "bg-teal-50 text-teal-800 border-teal-200" },
    ATTENDEE: { label: "Attendee", style: "bg-sky-50 text-sky-800 border-sky-200" },
    STAFF: { label: "Door Staff", style: "bg-amber-50 text-amber-800 border-amber-200" },
  };
  const info = map[role];
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${info.style}`}>
      {info.label}
    </span>
  );
}

export function CategoryPill({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-stone-600">
      {category}
    </span>
  );
}
