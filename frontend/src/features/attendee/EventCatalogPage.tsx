import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Minus, Plus, Search, Ticket, X } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/apiClient";
import type { EventItem } from "../../types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const BANNER_GRADIENTS = [
  "bg-gradient-to-br from-[#FF4D2A] via-[#E63E1C] to-[#7C2D12]",
  "bg-gradient-to-br from-[#0F1115] via-[#1F242D] to-[#334155]",
  "bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#78350F]",
  "bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#0F1115]",
];

type PurchaseFeedback = {
  tone: "success" | "error" | "info";
  title: string;
  message: string;
  status: number;
};

type FilterMode = "ALL" | "AVAILABLE" | "FAST";

function formatDateParts(iso: string) {
  const date = new Date(iso);
  return {
    month: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    day: date.toLocaleString("en-US", { day: "2-digit" }),
    time: date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  };
}

function getBannerGradient(id: string, index: number) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return BANNER_GRADIENTS[(hash + index) % BANNER_GRADIENTS.length];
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
      if (filter === "FAST") {
        const ratio = event.tickets_remaining / Math.max(1, event.capacity);
        return event.tickets_remaining > 0 && ratio <= 0.2;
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
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1115] sm:text-3xl">
            Live Events
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Browse published events with real-time seat availability.
          </p>
        </div>
        {user?.role === "ATTENDEE" && (
          <Link
            to="/tickets"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F1115] transition-all duration-150 hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98]"
          >
            <Ticket className="h-4 w-4 text-[#FF4D2A]" strokeWidth={1.75} />
            My Tickets
          </Link>
        )}
      </div>

      {/* Search & filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events or venues..."
            className="w-full rounded-full border border-zinc-200/80 bg-white py-2 pl-10 pr-4 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
          />
        </div>

        <div className="inline-flex self-start rounded-full border border-zinc-200/80 bg-white p-1">
          {(
            [
              ["ALL", "All"],
              ["AVAILABLE", "Available"],
              ["FAST", "Selling Fast"],
            ] as [FilterMode, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                filter === key
                  ? "bg-[#0F1115] text-white"
                  : "text-zinc-600 hover:text-[#0F1115]"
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
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white"
            >
              <div className="h-28 animate-pulse bg-zinc-200/70" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200/70" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
                <div className="h-2 w-full animate-pulse rounded-full bg-zinc-100" />
                <div className="h-9 w-full animate-pulse rounded-xl bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-[#0F1115]">No matching events found.</p>
          {(query || filter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("ALL");
              }}
              className="mt-2 text-xs font-semibold text-[#FF4D2A] underline underline-offset-2"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event, idx) => {
            const d = formatDateParts(event.starts_at);
            const soldOut = event.tickets_remaining <= 0;
            const sellingFast =
              !soldOut && event.tickets_remaining / Math.max(1, event.capacity) <= 0.2;
            const pct = Math.min(
              100,
              Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
            );

            return (
              <article
                key={event.id}
                style={{ animationDelay: `${idx * 50}ms` }}
                className="animate-fade-slide-up group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-900/5"
              >
                <div>
                  {/* Curated warm/dark banner */}
                  <div
                    className={`relative flex h-28 items-start justify-between p-4 ${getBannerGradient(
                      event.id,
                      idx
                    )}`}
                  >
                    <div className="flex flex-col items-center justify-center rounded-lg bg-white px-2.5 py-1.5 leading-none text-[#0F1115] shadow-sm">
                      <span className="text-[10px] font-semibold text-zinc-500">{d.month}</span>
                      <span className="mt-0.5 text-sm font-bold tabular-nums">{d.day}</span>
                    </div>

                    {soldOut ? (
                      <span className="rounded-full bg-[#EF4444] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        Sold Out
                      </span>
                    ) : sellingFast ? (
                      <span className="rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        Selling Fast
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        </span>
                        Live · {d.time}
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-bold tracking-tight text-[#0F1115] transition-colors group-hover:text-[#FF4D2A]">
                        {event.title}
                      </h2>
                      <span className="shrink-0 text-sm font-bold tabular-nums text-[#0F1115]">
                        ${Number(event.price).toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      {event.venue}
                    </p>
                    {event.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                        {event.description}
                      </p>
                    )}

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span
                          className={
                            soldOut
                              ? "font-semibold text-[#EF4444]"
                              : sellingFast
                                ? "font-semibold text-[#F59E0B]"
                                : "text-zinc-500"
                          }
                        >
                          {soldOut
                            ? "Sold Out"
                            : `${event.tickets_remaining} of ${event.capacity} left`}
                        </span>
                        <span className="text-zinc-400">{pct}% claimed</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ease-out ${
                            soldOut
                              ? "bg-[#EF4444]"
                              : sellingFast
                                ? "bg-[#F59E0B]"
                                : "bg-[#10B981]"
                          }`}
                          style={{ width: `${Math.max(event.tickets_sold > 0 ? 4 : 0, pct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  {user?.role === "ATTENDEE" ? (
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => openModal(event)}
                      className="w-full rounded-xl bg-[#FF4D2A] px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
                    >
                      {soldOut ? "Sold Out" : "Get Tickets"}
                    </button>
                  ) : !user ? (
                    <Link
                      to="/login"
                      className="block w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-center text-sm font-semibold text-[#0F1115] transition-all duration-150 hover:border-zinc-300 hover:bg-white active:scale-[0.98]"
                    >
                      Sign in to purchase
                    </Link>
                  ) : (
                    <p className="rounded-xl border border-zinc-200/80 bg-zinc-50 py-2 text-center text-xs text-zinc-500">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1115]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="purchase-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="animate-modal-in w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200/80 bg-zinc-50 px-6 py-4">
              <div>
                <h2
                  id="purchase-modal-title"
                  className="text-base font-bold tracking-tight text-[#0F1115]"
                >
                  Checkout
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">{selectedEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/60 hover:text-[#0F1115]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handlePurchase} className="space-y-5 p-6">
              {/* Quantity stepper */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#0F1115]">Tickets</p>
                  <p className="text-xs tabular-nums text-zinc-500">
                    {selectedEvent.tickets_remaining} remaining (max {maxQuantity})
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 p-1">
                  <button
                    type="button"
                    disabled={quantity <= 1 || submitting}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0F1115] shadow-xs transition-all duration-150 hover:bg-zinc-100 active:scale-[0.95] disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                  <span className="w-8 text-center text-sm font-bold tabular-nums text-[#0F1115]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= maxQuantity || submitting}
                    onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0F1115] shadow-xs transition-all duration-150 hover:bg-zinc-100 active:scale-[0.95] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {/* Live total summary */}
              <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50 p-4 text-sm">
                <div className="flex items-center justify-between text-zinc-600">
                  <span className="tabular-nums">
                    ${Number(selectedEvent.price).toFixed(2)} × {quantity}
                  </span>
                  <span className="tabular-nums">
                    ${(Number(selectedEvent.price) * quantity).toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-zinc-200 pt-2 font-bold text-[#0F1115]">
                  <span>Total</span>
                  <span
                    key={quantity}
                    className="animate-price-pop text-lg tabular-nums text-[#0F1115]"
                  >
                    ${(Number(selectedEvent.price) * quantity).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Segmented Payment Simulation toggle */}
              <fieldset>
                <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Payment Simulation
                </legend>
                <div className="mt-2 grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1">
                  <label
                    className={`cursor-pointer rounded-lg px-3 py-2 text-center text-xs font-semibold transition-all duration-150 ${
                      simulatePayment === "succeed"
                        ? "bg-[#10B981] text-white shadow-xs"
                        : "text-zinc-600 hover:text-[#0F1115]"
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
                    className={`cursor-pointer rounded-lg px-3 py-2 text-center text-xs font-semibold transition-all duration-150 ${
                      simulatePayment === "fail"
                        ? "bg-[#EF4444] text-white shadow-xs"
                        : "text-zinc-600 hover:text-[#0F1115]"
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
                    className="block w-full rounded-xl bg-[#0F1115] px-4 py-3 text-center text-sm font-semibold text-white transition-all duration-150 hover:bg-[#FF4D2A] active:scale-[0.98]"
                  >
                    View My Tickets
                  </Link>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF4D2A] px-4 py-3 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98] disabled:opacity-50"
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
