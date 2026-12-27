import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Calendar, MapPin } from "lucide-react";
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
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            to="/organizer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 transition hover:text-[#111110]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-[#111110]">
            {isEditing ? "Edit Event" : "Create Event"}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Save privately as a draft or publish straight to the evtick catalog.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-5">
          <StatusBanner tone="error" title="Could not save event" message={error} />
        </div>
      )}

      {loading ? (
        <div className="mt-7 h-72 animate-pulse rounded-3xl border border-[#E7E4DF] bg-white" />
      ) : (
        <div className="mt-7 grid gap-8 lg:grid-cols-12">
          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-3xl border border-[#E7E4DF] bg-white p-6 sm:p-8 lg:col-span-7"
          >
            <div>
              <label htmlFor="event-title" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Title
              </label>
              <input
                id="event-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                placeholder="Summer Rooftop Sessions"
              />
            </div>

            <div>
              <label htmlFor="event-description" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Description
              </label>
              <textarea
                id="event-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                placeholder="Tell attendees what makes this night unforgettable."
              />
            </div>

            <div>
              <label htmlFor="event-venue" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Venue
              </label>
              <input
                id="event-venue"
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                placeholder="Skylight Terrace, Addis Ababa"
              />
            </div>

            <div>
              <label htmlFor="event-starts-at" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Starts at
              </label>
              <input
                id="event-starts-at"
                type="datetime-local"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="event-price" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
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
                  className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 font-mono text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                />
              </div>

              <div>
                <label htmlFor="event-capacity" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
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
                  className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 font-mono text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                />
              </div>
            </div>

            <fieldset>
              <legend className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Visibility
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["DRAFT", "PUBLISHED"] as const).map((option) => (
                  <label
                    key={option}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-semibold transition ${
                      status === option
                        ? option === "PUBLISHED"
                          ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                          : "border-amber-500 bg-amber-50 text-amber-900"
                        : "border-[#E7E4DF] text-neutral-600 hover:bg-[#FAF9F7]"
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
                    {option === "PUBLISHED" ? "Published" : "Draft (Private)"}
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#111110] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF4D29] disabled:opacity-50"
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

          {/* Live preview */}
          <div className="lg:col-span-5">
            <div className="sticky top-24">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Live catalog preview
              </p>
              <div className="overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white shadow-lg">
                <div className="flex h-40 flex-col justify-between bg-gradient-to-br from-[#111110] via-[#28211E] to-[#FF4D29]/85 p-5 text-white">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs">
                      {status === "PUBLISHED" ? "Live" : "Draft"}
                    </span>
                    <span className="font-mono text-sm font-semibold">
                      ${Number(price || 0).toFixed(2)}
                    </span>
                  </div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-xs text-white/85">
                    <Calendar className="h-3.5 w-3.5" />
                    {startsAt ? new Date(startsAt).toLocaleString() : "Pick a date & time"}
                  </p>
                </div>
                <div className="p-5">
                  <h2 className="text-lg font-bold tracking-tight text-[#111110]">
                    {title.trim() || "Your event title"}
                  </h2>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-neutral-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {venue.trim() || "Venue location"}
                  </p>
                  <p className="mt-2.5 line-clamp-2 text-sm text-neutral-600">
                    {description.trim() || "Your event description will appear here."}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 text-xs">
                    <span className="font-semibold text-emerald-700">
                      {Number(capacity) || 0} seats available
                    </span>
                    <span className="font-mono text-neutral-400">evtick</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
