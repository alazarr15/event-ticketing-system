import type {
  AuthResponse,
  CheckInAttempt,
  CheckInResponse,
  Order,
  OrganizerAttendeeTicket,
  OrganizerEvent,
  OrganizerOverview,
  PublicEvent,
  StaffEvent,
  Ticket,
  User,
} from "../types";

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || "";
const ACCESS_KEY = "gatepass_access_token";
const REFRESH_KEY = "gatepass_refresh_token";

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: unknown;

  constructor(message: string, status: number, code?: string, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string") return record.detail;
    if (typeof record.message === "string") return record.message;
    for (const value of Object.values(record)) {
      if (Array.isArray(value) && value.length > 0 && typeof value[0] === "string") {
        return value[0];
      }
      if (typeof value === "string") return value;
    }
  }
  return fallback;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshToken(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const resp = await fetch(`${BASE_URL}/api/auth/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!resp.ok) {
        clearTokens();
        return false;
      }
      const data = (await resp.json()) as { access: string };
      localStorage.setItem(ACCESS_KEY, data.access);
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
  allowErrorStatus?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const { skipAuth, allowErrorStatus, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);
  if (!reqHeaders.has("Content-Type") && rest.body) {
    reqHeaders.set("Content-Type", "application/json");
  }
  if (!skipAuth) {
    const token = getAccessToken();
    if (token) {
      reqHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...rest, headers: reqHeaders });
  } catch {
    throw new ApiError("Network error. Please check your connection and try again.", 0, "NETWORK_ERROR");
  }

  if (response.status === 401 && !skipAuth && !retried && getRefreshToken()) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return request<T>(path, options, true);
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok && !allowErrorStatus) {
    const code =
      data && typeof data === "object" && "code" in data
        ? String((data as Record<string, unknown>).code)
        : undefined;
    throw new ApiError(extractErrorMessage(data, `Request failed (${response.status})`), response.status, code, data);
  }

  return data as T;
}

export const api = {
  // Auth
  register(payload: { email: string; full_name: string; password: string }) {
    return request<AuthResponse>("/api/auth/register/", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },
  login(payload: { email: string; password: string }) {
    return request<AuthResponse>("/api/auth/login/", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },
  me() {
    return request<User>("/api/auth/me/");
  },

  // Public events
  listPublicEvents(params?: { search?: string; category?: string }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.category && params.category !== "ALL") qs.set("category", params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<PublicEvent[]>(`/api/events/${suffix}`, { skipAuth: !getAccessToken() });
  },
  getPublicEvent(id: string) {
    return request<PublicEvent>(`/api/events/${id}/`, { skipAuth: !getAccessToken() });
  },

  // Attendee purchases & wallet
  purchaseTickets(
    eventId: string,
    payload: { quantity: number; simulate_payment: "success" | "fail" | "random"; idempotency_key: string }
  ) {
    return request<Order>(`/api/events/${eventId}/purchase/`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listOrders() {
    return request<Order[]>("/api/orders/");
  },
  listTickets() {
    return request<Ticket[]>("/api/tickets/");
  },
  getTicket(id: string) {
    return request<Ticket>(`/api/tickets/${id}/`);
  },

  // Organizer
  getOrganizerOverview() {
    return request<OrganizerOverview>("/api/organizer/overview/");
  },
  listOrganizerEvents() {
    return request<OrganizerEvent[]>("/api/organizer/events/");
  },
  getOrganizerEvent(id: string) {
    return request<OrganizerEvent>(`/api/organizer/events/${id}/`);
  },
  createEvent(payload: {
    title: string;
    description: string;
    venue: string;
    category: string;
    starts_at: string;
    ends_at: string;
    ticket_price: string;
    total_quantity: number;
    publish_now?: boolean;
  }) {
    return request<OrganizerEvent>("/api/organizer/events/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateEvent(
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      venue: string;
      category: string;
      starts_at: string;
      ends_at: string;
      ticket_price: string;
      total_quantity: number;
    }>
  ) {
    return request<OrganizerEvent>(`/api/organizer/events/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteEvent(id: string) {
    return request<void>(`/api/organizer/events/${id}/`, { method: "DELETE" });
  },
  publishEvent(id: string) {
    return request<OrganizerEvent>(`/api/organizer/events/${id}/publish/`, { method: "POST" });
  },
  unpublishEvent(id: string) {
    return request<OrganizerEvent>(`/api/organizer/events/${id}/unpublish/`, { method: "POST" });
  },
  cancelEvent(id: string) {
    return request<OrganizerEvent>(`/api/organizer/events/${id}/cancel/`, { method: "POST" });
  },
  listEventAttendees(id: string) {
    return request<OrganizerAttendeeTicket[]>(`/api/organizer/events/${id}/attendees/`);
  },

  // Door staff
  listStaffEvents() {
    return request<StaffEvent[]>("/api/staff/events/");
  },
  checkInTicket(payload: { code: string; event_id?: string | null }) {
    // Allow 404/409 JSON payloads to return cleanly so the scanner displays exact refusal reasons
    return request<CheckInResponse>("/api/checkin/", {
      method: "POST",
      body: JSON.stringify(payload),
      allowErrorStatus: true,
    });
  },
  getCheckInHistory(eventId?: string) {
    const qs = eventId ? `?event_id=${encodeURIComponent(eventId)}` : "";
    return request<CheckInAttempt[]>(`/api/checkin/history/${qs}`);
  },
};
