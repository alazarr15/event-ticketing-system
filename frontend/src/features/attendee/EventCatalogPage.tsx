import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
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

export function EventCatalogPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          title: "Purchase confirmed (201)",
          message: `Order ${data.order_id ?? ""} is ${data.status ?? "PAID"}. Your tickets are ready in My Tickets.`,
        });
        await loadEvents();
      } else if (res.status === 402) {
        setFeedback({
          tone: "error",
          status: 402,
          title: "Payment failed (402)",
          message: data.detail || "Simulated payment declined. No tickets were issued and inventory is unchanged.",
        });
      } else if (res.status === 409) {
        setFeedback({
          tone: "error",
          status: 409,
          title: "Not enough tickets remaining (409)",
          message: data.detail || "Capacity was reached before your order could complete.",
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Upcoming Events</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Browse published events and purchase tickets with instant confirmation.
          </p>
        </div>
        {user?.role === "ATTENDEE" && (
          <Link
            to="/tickets"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
          >
            My Tickets
          </Link>
        )}
      </div>

      {error && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Could not load events" message={error} />
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-neutral-500">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-neutral-300 p-8 text-center">
          <p className="text-sm text-neutral-600">No published events are available right now.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {events.map((event) => {
            const soldOut = event.tickets_remaining <= 0;
            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold text-neutral-900">{event.title}</h2>
                    <span className="shrink-0 rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-800">
                      ${Number(event.price).toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">{event.description || "No description provided."}</p>
                  <dl className="mt-4 space-y-1 text-xs text-neutral-600">
                    <div>
                      <dt className="inline font-medium text-neutral-800">Venue: </dt>
                      <dd className="inline">{event.venue}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-neutral-800">Starts: </dt>
                      <dd className="inline">{new Date(event.starts_at).toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-neutral-800">Availability: </dt>
                      <dd className={`inline font-medium ${soldOut ? "text-rose-700" : "text-emerald-700"}`}>
                        {soldOut
                          ? "Sold out"
                          : `${event.tickets_remaining} of ${event.capacity} remaining`}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5">
                  {user?.role === "ATTENDEE" ? (
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => openModal(event)}
                      className="w-full rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {soldOut ? "Sold out" : "Buy tickets"}
                    </button>
                  ) : !user ? (
                    <Link
                      to="/login"
                      className="block w-full rounded-md border border-neutral-300 px-4 py-2 text-center text-sm font-medium text-neutral-900 hover:bg-neutral-50"
                    >
                      Sign in as attendee to buy
                    </Link>
                  ) : (
                    <p className="text-center text-xs text-neutral-500">
                      Ticket purchasing is available to attendee accounts.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="purchase-modal-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="purchase-modal-title" className="text-lg font-semibold text-neutral-900">
                  Purchase tickets
                </h2>
                <p className="text-sm text-neutral-600">{selectedEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="text-sm text-neutral-500 hover:text-neutral-900"
              >
                Close
              </button>
            </div>

            <form onSubmit={handlePurchase} className="mt-5 space-y-4">
              <div>
                <label htmlFor="purchase-quantity" className="block text-sm font-medium text-neutral-800">
                  Quantity (remaining: {selectedEvent.tickets_remaining})
                </label>
                <input
                  id="purchase-quantity"
                  type="number"
                  min={1}
                  max={Math.min(10, Math.max(1, selectedEvent.tickets_remaining))}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                  className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <fieldset>
                <legend className="block text-sm font-medium text-neutral-800">
                  Simulated payment outcome
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label
                    className={`cursor-pointer rounded-md border px-3 py-2 text-center text-sm font-medium ${
                      simulatePayment === "succeed"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-neutral-300 text-neutral-700"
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
                    className={`cursor-pointer rounded-md border px-3 py-2 text-center text-sm font-medium ${
                      simulatePayment === "fail"
                        ? "border-rose-600 bg-rose-50 text-rose-900"
                        : "border-neutral-300 text-neutral-700"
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
                    Fail
                  </label>
                </div>
              </fieldset>

              <div className="flex items-center justify-between border-t border-neutral-100 pt-3 text-sm">
                <span className="text-neutral-600">Total</span>
                <span className="font-semibold text-neutral-900">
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

              <div className="flex items-center justify-end gap-2 pt-2">
                {feedback?.status === 201 ? (
                  <Link
                    to="/tickets"
                    className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
                  >
                    View My Tickets
                  </Link>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                  >
                    {submitting ? "Processing..." : "Confirm purchase"}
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
