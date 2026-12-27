import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Minus, Plus, Search, Ticket, X } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/apiClient";
import type { EventItem } from "../../types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

type PurchaseFeedback = {
  tone: "success" | "error" | "info";
  title: string;
  message: string;
  status: number;
};

type FilterMode = "ALL" | "AVAILABLE" | "LOW";

function formatDateParts(iso: string) {
  const date = new Date(iso);
  return {
    month: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    day: date.toLocaleString("en-US", { day: "2-digit" }),
    time: date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  };
}

export function EventCatalogPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("ALL");

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [simulatePayment, setSimulatePayment] = useState<"succeed" | "fail">("succeed");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<PurchaseFeedback | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<EventItem[]>("/events/");
      setEvents(data.filter((item) => item.status === "PUBLISHED"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesQuery =
        !q ||
        event.title.toLowerCase().includes(q) ||
        event.venue.toLowerCase().includes(q) ||
        event.description.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (filter === "AVAILABLE") return event.tickets_remaining > 0;
      if (filter === "LOW") {
        const ratio = event.tickets_remaining / Math.max(1, event.capacity);
        return event.tickets_remaining > 0 && ratio <= 0.25;
      }
      return true;
    });
  }, [events, query, filter]);

  const openModal = (event: EventItem) => {
    setSelectedEvent(event);
    setQuantity(1);
    setSimulatePayment("succeed");
    setFeedback(null);
  };

  const closeModal = () => {
    if (submitting) return;
    setSelectedEvent(null);
    setFeedback(null);
  };

  const maxQuantity = selectedEvent
    ? Math.min(10, Math.max(1, selectedEvent.tickets_remaining))
    : 1;

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${API_BASE}/orders/purchase/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          event_id: selectedEvent.id,
          quantity,
          simulate_payment: simulatePayment,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        order_id?: string;
        status?: string;
        detail?: string;
      };

      if (res.status === 201) {
        setFeedback({
          tone: "success",
          status: 201,
          title: "Order confirmed",
          message: `Order ${data.order_id?.slice(0, 8) ?? ""} marked ${data.status ?? "PAID"}. Your tickets are ready in My Tickets.`,
        });
        await loadEvents();
      } else if (res.status === 402) {
        setFeedback({
          tone: "error",
          status: 402,
          title: "Payment declined (402)",
          message: data.detail || "No tickets were issued and inventory remains unchanged.",
        });
      } else if (res.status === 409) {
        setFeedback({
          tone: "error",
          status: 409,
          title: "Sold out / conflict (409)",
          message: data.detail || "Not enough tickets remaining to complete this order.",
        });
        await loadEvents();
      } else {
        setFeedback({
          tone: "error",
          status: res.status,
          title: `Purchase failed (${res.status})`,
          message: data.detail || "Unable to complete purchase.",
        });
      }
    } catch (err) {
      setFeedback({
        tone: "error",
        status: 0,
        title: "Network error",
        message: err instanceof Error ? err.message : "Could not reach the server.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">Events</h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Browse published events with live remaining capacity.
          </p>
        </div>
        {user?.role === "ATTENDEE" && (
          <Link
            to="/tickets"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E7E5E4] bg-white px-3.5 py-2 text-sm font-medium text-[#111111] transition-colors hover:bg-stone-50"
          >
            <Ticket className="h-4 w-4" strokeWidth={1.75} />
            My Tickets
          </Link>
        )}
      </div>

      {/* Search & filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events or venues..."
            className="w-full rounded-md border border-[#E7E5E4] bg-white py-2 pl-9 pr-3 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
          />
        </div>

        <div className="inline-flex self-start rounded-md border border-[#E7E5E4] bg-white p-0.5">
          {(
            [
              ["ALL", "All"],
              ["AVAILABLE", "Available"],
              ["LOW", "Low Stock"],
            ] as [FilterMode, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === key
                  ? "bg-[#111111] text-white"
                  : "text-[#57534E] hover:text-[#111111]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-5">
          <StatusBanner tone="error" title="Could not load events" message={error} />
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-lg border border-[#E7E5E4] bg-white p-5"
            />
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-[#E7E5E4] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#111111]">No matching events found.</p>
          {(query || filter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("ALL");
              }}
              className="mt-2 text-xs font-medium text-[#57534E] underline underline-offset-2 hover:text-[#111111]"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event) => {
            const d = formatDateParts(event.starts_at);
            const soldOut = event.tickets_remaining <= 0;
            const lowStock =
              !soldOut && event.tickets_remaining / Math.max(1, event.capacity) <= 0.25;
            const pct = Math.min(
              100,
              Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
            );

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs transition-colors hover:border-stone-400"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md border border-[#E7E5E4] bg-[#FAF9F6] leading-none">
                      <span className="text-[10px] font-medium text-[#57534E]">{d.month}</span>
                      <span className="mt-0.5 text-base font-semibold tabular-nums text-[#111111]">
                        {d.day}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-semibold tabular-nums text-[#111111]">
                        ${Number(event.price).toFixed(2)}
                      </p>
                      <p className="text-[11px] tabular-nums text-[#A8A29E]">{d.time}</p>
                    </div>
                  </div>

                  <h2 className="mt-4 text-base font-semibold tracking-tight text-[#111111]">
                    {event.title}
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#57534E]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    {event.venue}
                  </p>
                  {event.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
                      {event.description}
                    </p>
                  )}

                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span
                        className={
                          soldOut
                            ? "font-medium text-[#DC2626]"
                            : lowStock
                              ? "font-medium text-[#D97706]"
                              : "text-[#57534E]"
                        }
                      >
                        {soldOut
                          ? "Sold Out"
                          : `${event.tickets_remaining} of ${event.capacity} remaining`}
                      </span>
                      {lowStock && (
                        <span className="rounded-sm bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-medium text-[#D97706]">
                          Low Stock
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-stone-100">
                      <div
                        className={`h-full rounded-full ${
                          soldOut ? "bg-[#DC2626]" : lowStock ? "bg-[#D97706]" : "bg-[#059669]"
                        }`}
                        style={{ width: `${Math.max(event.tickets_sold > 0 ? 3 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  {user?.role === "ATTENDEE" ? (
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => openModal(event)}
                      className="w-full rounded-md bg-[#111111] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#292524] disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-[#57534E]"
                    >
                      {soldOut ? "Sold Out" : "Get Tickets"}
                    </button>
                  ) : !user ? (
                    <Link
                      to="/login"
                      className="block w-full rounded-md border border-[#E7E5E4] bg-white px-4 py-2 text-center text-sm font-medium text-[#111111] transition-colors hover:bg-stone-50"
                    >
                      Sign in to purchase
                    </Link>
                  ) : (
                    <p className="rounded-md border border-[#E7E5E4] bg-[#FAF9F6] py-2 text-center text-xs text-[#57534E]">
                      Attendee account required
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Checkout Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="purchase-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="animate-modal-pop w-full max-w-md rounded-lg border border-[#E7E5E4] bg-white shadow-xs">
            <div className="flex items-start justify-between gap-4 border-b border-[#E7E5E4] px-6 py-4">
              <div>
                <h2 id="purchase-modal-title" className="text-base font-semibold tracking-tight text-[#111111]">
                  Checkout
                </h2>
                <p className="mt-0.5 text-xs text-[#57534E]">{selectedEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#57534E] transition-colors hover:bg-stone-100 hover:text-[#111111]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handlePurchase} className="space-y-5 p-6">
              {/* Quantity selector */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#111111]">Quantity</p>
                  <p className="text-xs tabular-nums text-[#57534E]">
                    {selectedEvent.tickets_remaining} remaining (max {maxQuantity})
                  </p>
                </div>
                <div className="inline-flex items-center rounded-md border border-[#E7E5E4] bg-white">
                  <button
                    type="button"
                    disabled={quantity <= 1 || submitting}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex h-8 w-8 items-center justify-center text-[#111111] transition-colors hover:bg-stone-50 disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                  <span className="w-9 border-x border-[#E7E5E4] text-center text-sm font-medium tabular-nums text-[#111111]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= maxQuantity || submitting}
                    onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                    className="inline-flex h-8 w-8 items-center justify-center text-[#111111] transition-colors hover:bg-stone-50 disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {/* Order summary */}
              <div className="space-y-2 rounded-md border border-[#E7E5E4] bg-[#FAF9F6] p-3.5 text-sm">
                <div className="flex items-center justify-between text-[#57534E]">
                  <span className="tabular-nums">
                    ${Number(selectedEvent.price).toFixed(2)} × {quantity}
                  </span>
                  <span className="tabular-nums">
                    ${(Number(selectedEvent.price) * quantity).toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#E7E5E4] pt-2 font-semibold text-[#111111]">
                  <span>Total</span>
                  <span className="tabular-nums">
                    ${(Number(selectedEvent.price) * quantity).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Test mode segmented toggle */}
              <fieldset>
                <legend className="text-xs font-medium text-[#57534E]">Simulated Payment</legend>
                <div className="mt-2 grid grid-cols-2 rounded-md border border-[#E7E5E4] bg-[#FAF9F6] p-0.5">
                  <label
                    className={`cursor-pointer rounded-sm px-3 py-1.5 text-center text-xs font-medium transition-colors ${
                      simulatePayment === "succeed"
                        ? "border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                        : "text-[#57534E] hover:text-[#111111]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="simulate_payment"
                      value="succeed"
                      checked={simulatePayment === "succeed"}
                      onChange={() => setSimulatePayment("succeed")}
                      className="sr-only"
                    />
                    Succeed
                  </label>
                  <label
                    className={`cursor-pointer rounded-sm px-3 py-1.5 text-center text-xs font-medium transition-colors ${
                      simulatePayment === "fail"
                        ? "border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                        : "text-[#57534E] hover:text-[#111111]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="simulate_payment"
                      value="fail"
                      checked={simulatePayment === "fail"}
                      onChange={() => setSimulatePayment("fail")}
                      className="sr-only"
                    />
                    Decline
                  </label>
                </div>
              </fieldset>

              {feedback && (
                <StatusBanner
                  tone={feedback.tone}
                  title={feedback.title}
                  message={feedback.message}
                />
              )}

              <div>
                {feedback?.status === 201 ? (
                  <Link
                    to="/tickets"
                    className="block w-full rounded-md bg-[#111111] px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-[#292524]"
                  >
                    Go to My Tickets
                  </Link>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-[#111111] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#292524] disabled:opacity-50"
                  >
                    {submitting && (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    )}
                    {submitting ? "Processing..." : "Confirm Purchase"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
