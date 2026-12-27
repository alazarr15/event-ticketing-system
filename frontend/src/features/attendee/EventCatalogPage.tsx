import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  MapPin,
  Minus,
  Plus,
  Search,
  Ticket,
  X,
} from "lucide-react";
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

type FilterMode = "ALL" | "AVAILABLE" | "FAST";

const CARD_GRADIENTS = [
  "from-[#111110] via-[#261E1B] to-[#FF4D29]/85",
  "from-[#0F2421] via-[#134E4A] to-[#0D9488]/80",
  "from-[#1C1917] via-[#443326] to-[#D97706]/80",
  "from-[#171717] via-[#2B253A] to-[#6366F1]/75",
];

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
        return event.tickets_remaining > 0 && ratio <= 0.35;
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
          title: "Order confirmed (201)",
          message: `Order ${data.order_id?.slice(0, 8) ?? ""} is ${data.status ?? "PAID"}. Your QR passes are ready in My Tickets.`,
        });
        await loadEvents();
      } else if (res.status === 402) {
        setFeedback({
          tone: "error",
          status: 402,
          title: "Payment declined (402)",
          message:
            data.detail || "Simulated payment failed. No tickets were issued and inventory is unchanged.",
        });
      } else if (res.status === 409) {
        setFeedback({
          tone: "error",
          status: 409,
          title: "Sold out / conflict (409)",
          message: data.detail || "Capacity was reached before your order completed.",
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
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF4D29]">
            evtick live drops
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-[-0.03em] text-[#111110] sm:text-4xl">
            Upcoming events
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Real-time seat availability straight from PostgreSQL.
          </p>
        </div>
        {user?.role === "ATTENDEE" && (
          <Link
            to="/tickets"
            className="inline-flex items-center gap-2 rounded-full border border-[#E7E4DF] bg-white px-4 py-2 text-sm font-semibold text-[#111110] transition hover:border-[#111110]"
          >
            <Ticket className="h-4 w-4 text-[#FF4D29]" />
            My Tickets
          </Link>
        )}
      </div>

      {/* Search & Filter bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, venue, or vibe..."
            className="w-full rounded-full border border-[#E7E4DF] bg-white py-2.5 pl-10 pr-4 text-sm transition focus:border-[#111110] focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
          />
        </div>

        <div className="inline-flex self-start rounded-full border border-[#E7E4DF] bg-white p-1">
          {(
            [
              ["ALL", "All"],
              ["AVAILABLE", "Available"],
              ["FAST", "Selling fast"],
            ] as [FilterMode, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "bg-[#111110] text-white"
                  : "text-neutral-600 hover:text-[#111110]"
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
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-2xl border border-[#E7E4DF] bg-white p-5"
            >
              <div className="h-32 rounded-xl bg-neutral-100" />
              <div className="mt-4 h-5 w-2/3 rounded bg-neutral-100" />
              <div className="mt-2 h-3 w-full rounded bg-neutral-100" />
              <div className="mt-6 h-10 rounded-full bg-neutral-100" />
            </div>
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#D8D4CE] bg-white p-12 text-center">
          <p className="text-sm font-medium text-neutral-700">No matching published events found.</p>
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("ALL");
              }}
              className="mt-3 text-xs font-semibold text-[#FF4D29] underline"
            >
              Clear search & filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event, idx) => {
            const soldOut = event.tickets_remaining <= 0;
            const pct = Math.min(
              100,
              Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
            );
            const sellingFast = !soldOut && event.tickets_remaining / Math.max(1, event.capacity) <= 0.35;
            const gradient = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];

            return (
              <article
                key={event.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#111110]/20 hover:shadow-[0_22px_50px_-22px_rgba(17,17,16,0.22)]"
              >
                <div>
                  <div
                    className={`relative flex h-36 flex-col justify-between overflow-hidden bg-gradient-to-br p-5 text-white ${gradient}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs">
                        {soldOut ? "Sold out" : sellingFast ? "Selling fast" : "Open"}
                      </span>
                      <span className="font-mono text-sm font-semibold">
                        ${Number(event.price).toFixed(2)}
                      </span>
                    </div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-xs text-white/85">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(event.starts_at).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  <div className="p-5">
                    <h2 className="text-lg font-bold tracking-tight text-[#111110] transition group-hover:text-[#FF4D29]">
                      {event.title}
                    </h2>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-neutral-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {event.venue}
                    </p>
                    <p className="mt-2.5 line-clamp-2 text-sm text-neutral-600">
                      {event.description || "Join us live on evtick."}
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`font-semibold ${
                            soldOut
                              ? "text-rose-600"
                              : sellingFast
                                ? "text-[#FF4D29]"
                                : "text-emerald-700"
                          }`}
                        >
                          {soldOut
                            ? "Sold out"
                            : `${event.tickets_remaining} of ${event.capacity} left`}
                        </span>
                        <span className="font-mono text-neutral-400">{pct}% claimed</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            soldOut ? "bg-rose-400" : sellingFast ? "bg-[#FF4D29]" : "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.max(4, pct)}%` }}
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
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111110] px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#FF4D29] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {soldOut ? "Sold out" : "Get Tickets"}
                      {!soldOut && <ArrowRight className="h-4 w-4" />}
                    </button>
                  ) : !user ? (
                    <Link
                      to="/login"
                      className="block w-full rounded-full border border-[#E7E4DF] bg-[#FAF9F7] px-4 py-2.5 text-center text-sm font-semibold text-[#111110] transition hover:border-[#111110] hover:bg-white"
                    >
                      Sign in as attendee to buy
                    </Link>
                  ) : (
                    <p className="rounded-full bg-[#FAF9F7] py-2 text-center text-xs font-medium text-neutral-500">
                      Attendee account required to purchase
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="purchase-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="animate-modal-pop w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E7E4DF] bg-[#FAF9F7] px-6 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FF4D29]">
                  evtick checkout
                </p>
                <h2 id="purchase-modal-title" className="mt-0.5 text-lg font-bold text-[#111110]">
                  {selectedEvent.title}
                </h2>
                <p className="text-xs text-neutral-500">
                  {selectedEvent.venue} · ${Number(selectedEvent.price).toFixed(2)} each
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E7E4DF] bg-white text-neutral-500 transition hover:text-[#111110]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePurchase} className="space-y-5 p-6">
              {/* Quantity Stepper */}
              <div className="flex items-center justify-between rounded-2xl border border-[#E7E4DF] bg-[#FAF9F7] p-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#111110]">Tickets</p>
                  <p className="text-xs text-neutral-500">
                    {selectedEvent.tickets_remaining} remaining (max {maxQuantity})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={quantity <= 1 || submitting}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E7E4DF] bg-white text-[#111110] transition hover:border-[#111110] disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-mono text-base font-bold text-[#111110]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= maxQuantity || submitting}
                    onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E7E4DF] bg-white text-[#111110] transition hover:border-[#111110] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Payment simulator toggle */}
              <fieldset>
                <legend className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Simulate payment outcome
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-semibold transition ${
                      simulatePayment === "succeed"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs"
                        : "border-[#E7E4DF] text-neutral-600 hover:bg-[#FAF9F7]"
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
                    Succeed (201)
                  </label>
                  <label
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-semibold transition ${
                      simulatePayment === "fail"
                        ? "border-rose-600 bg-rose-50 text-rose-900 shadow-xs"
                        : "border-[#E7E4DF] text-neutral-600 hover:bg-[#FAF9F7]"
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
                    Fail (402)
                  </label>
                </div>
              </fieldset>

              <div className="flex items-center justify-between border-t border-[#E7E4DF] pt-4">
                <span className="text-sm text-neutral-600">Total due</span>
                <span className="font-mono text-2xl font-bold text-[#111110]">
                  ${(Number(selectedEvent.price) * quantity).toFixed(2)}
                </span>
              </div>

              {feedback && (
                <StatusBanner
                  tone={feedback.tone}
                  title={feedback.title}
                  message={feedback.message}
                />
              )}

              <div className="flex items-center justify-end gap-2">
                {feedback?.status === 201 ? (
                  <Link
                    to="/tickets"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111110] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#FF4D29]"
                  >
                    View My Tickets
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111110] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#FF4D29] disabled:opacity-50"
                  >
                    {submitting ? "Locking seats..." : "Confirm purchase"}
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
