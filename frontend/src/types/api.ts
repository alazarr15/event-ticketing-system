export type UserRole = "ORGANIZER" | "ATTENDEE" | "DOOR_STAFF";

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  venue: string;
  starts_at: string;
  price: string;
  capacity: number;
  tickets_sold: number;
  tickets_remaining: number;
  checked_in_count: number;
  status: "DRAFT" | "PUBLISHED";
}

export interface TicketItem {
  id: string;
  code: string;
  event: string;
  event_title: string;
  status: "VALID" | "USED" | "CANCELLED";
  checked_in_at: string | null;
}

export interface CheckInResult {
  allowed: boolean;
  reason: string;
  ticket_code: string;
}
