import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { apiRequest } from "../../lib/apiClient";
import type { EventItem } from "../../types/api";

function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function EventFormPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("id");
  const isEditing = Boolean(editId);
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [price, setPrice] = useState("25.00");
  const [capacity, setCapacity] = useState("100");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");

  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiRequest<EventItem>(`/events/${editId}/`)
      .then((event) => {
        if (cancelled) return;
        setTitle(event.title);
        setDescription(event.description);
        setVenue(event.venue);
        setStartsAt(toDateTimeLocal(event.starts_at));
        setPrice(event.price);
        setCapacity(String(event.capacity));
        setStatus(event.status);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load event.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [editId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !venue.trim() || !startsAt) {
      setError("Title, venue, and start date/time are required.");
      return;
    }

    const parsedCapacity = Number(capacity);
    const parsedPrice = Number(price);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      setError("Capacity must be a positive whole number.");
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError("Price must be zero or greater.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        venue: venue.trim(),
        starts_at: new Date(startsAt).toISOString(),
        price: parsedPrice.toFixed(2),
        capacity: parsedCapacity,
        status,
      };

      if (isEditing && editId) {
        await apiRequest<EventItem>(`/events/${editId}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest<EventItem>("/events/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      navigate("/organizer", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save event.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-lg mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {isEditing ? "Edit Event" : "Create Event"}
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Configure details and choose whether to save as draft or publish immediately.
          </p>
        </div>
        <Link to="/organizer" className="text-sm text-neutral-600 underline hover:text-neutral-900">
          Back
        </Link>
      </div>

      {error && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Could not save event" message={error} />
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-neutral-500">Loading event...</p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-xl border border-neutral-200 bg-white p-6">
          <div>
            <label htmlFor="event-title" className="block text-sm font-medium text-neutral-800">
              Title
            </label>
            <input
              id="event-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              placeholder="Summer Tech Conference"
            />
          </div>

          <div>
            <label htmlFor="event-description" className="block text-sm font-medium text-neutral-800">
              Description
            </label>
            <textarea
              id="event-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              placeholder="Short summary for attendees"
            />
          </div>

          <div>
            <label htmlFor="event-venue" className="block text-sm font-medium text-neutral-800">
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              placeholder="City Convention Center"
            />
          </div>

          <div>
            <label htmlFor="event-starts-at" className="block text-sm font-medium text-neutral-800">
              Starts at
            </label>
            <input
              id="event-starts-at"
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="event-price" className="block text-sm font-medium text-neutral-800">
                Price (USD)
              </label>
              <input
                id="event-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div>
              <label htmlFor="event-capacity" className="block text-sm font-medium text-neutral-800">
                Capacity
              </label>
              <input
                id="event-capacity"
                type="number"
                min="1"
                step="1"
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-neutral-800">Status</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["DRAFT", "PUBLISHED"] as const).map((option) => (
                <label
                  key={option}
                  className={`cursor-pointer rounded-md border px-3 py-2 text-center text-sm font-medium ${
                    status === option
                      ? option === "PUBLISHED"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-amber-600 bg-amber-50 text-amber-900"
                      : "border-neutral-300 text-neutral-700"
                  }`}
                >
                  <input
                    type="radio"
                    name="status"
                    value={option}
                    checked={status === option}
                    onChange={() => setStatus(option)}
                    className="sr-only"
                  />
                  {option === "PUBLISHED" ? "Published" : "Draft"}
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : status === "PUBLISHED"
                  ? "Create & publish event"
                  : "Save as draft"}
          </button>
        </form>
      )}
    </section>
  );
}
