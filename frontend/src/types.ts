export type UserRole = "ORGANIZER" | "ATTENDEE" | "STAFF";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  date_joined: string;
}

export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";
export type EventCategory = "TECH" | "MUSIC" | "DESIGN" | "BUSINESS" | "COMMUNITY";

export interface PublicEvent {
  id: string;
  title: string;
  description: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  ends_at: string;
  ticket_price: string;
  currency: string;
  total_quantity: number;
  available_quantity: number;
  is_sold_out: boolean;
  status: EventStatus;
  organizer_name: string;
}

export interface OrganizerEvent extends PublicEvent {
  sold_quantity: number;
  checked_in_count: number;
  revenue: string;
  created_at: string;
  updated_at: string;
}

export interface OrganizerOverview {
  total_events: number;
  published_events: number;
  draft_events: number;
  cancelled_events: number;
  total_capacity: number;
  total_sold: number;
  total_checked_in: number;
  total_revenue: string;
  currency: string;
}

export interface StaffEvent {
  id: string;
  title: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  checked_in_count: number;
}

export type TicketStatus = "VALID" | "USED" | "REVOKED";

export interface Ticket {
  id: string;
  code: string;
  status: TicketStatus;
  event_id: string;
  event_title: string;
  event_venue: string;
  event_starts_at: string;
  event_ends_at: string;
  event_status: EventStatus;
  event_category: EventCategory;
  owner_name: string;
  owner_email: string;
  checked_in_at: string | null;
  checked_in_by_name: string | null;
  created_at: string;
}

export interface OrganizerAttendeeTicket {
  id: string;
  code: string;
  status: TicketStatus;
  attendee_name: string;
  attendee_email: string;
  payment_reference: string;
  checked_in_at: string | null;
  checked_in_by_name: string | null;
  created_at: string;
}

export type PaymentStatus = "PAID" | "FAILED";

export interface Order {
  id: string;
  event_id: string;
  event_title: string;
  event_venue: string;
  event_starts_at: string;
  quantity: number;
  unit_price: string;
  total_amount: string;
  currency: string;
  payment_status: PaymentStatus;
  payment_reference: string;
  failure_reason: string;
  tickets: Ticket[];
  created_at: string;
}

export type CheckInResult =
  | "ADMITTED"
  | "ALREADY_USED"
  | "NOT_FOUND"
  | "WRONG_EVENT"
  | "REVOKED"
  | "EVENT_CANCELLED";

export interface CheckInResponse {
  admitted: boolean;
  result: CheckInResult;
  message: string;
  ticket: Ticket | null;
  attempt_id?: string;
  checked_at?: string;
}

export interface CheckInAttempt {
  id: string;
  submitted_code: string;
  result: CheckInResult;
  reason: string;
  event_title: string | null;
  attendee_name: string | null;
  staff_name: string;
  created_at: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}
