import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, MapPin } from "lucide-react";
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

  const submitWithStatus = async (targetStatus: "DRAFT" | "PUBLISHED") => {
    setError(null);
    setStatus(targetStatus);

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
        status: targetStatus,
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitWithStatus(status);
  };

  const previewDate = startsAt ? new Date(startsAt) : null;
  const previewMonth =
    previewDate && !Number.isNaN(previewDate.getTime())
      ? previewDate.toLocaleString("en-US", { month: "short" }).toUpperCase()
      : "MON";
  const previewDay =
    previewDate && !Number.isNaN(previewDate.getTime())
      ? previewDate.toLocaleString("en-US", { day: "2-digit" })
      : "--";

  return (
    <section>
      <div>
        <Link
          to="/organizer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 transition-colors hover:text-[#0F1115]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Back to Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F1115] sm:text-3xl">
          {isEditing ? "Edit Event" : "Create Event"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Set event details, pricing, and capacity — save as a draft or publish live.
        </p>
      </div>

      {error && (
        <div className="mt-5">
          <StatusBanner tone="error" title="Could not save event" message={error} />
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl border border-zinc-200/80 bg-white lg:col-span-7" />
          <div className="h-64 animate-pulse rounded-2xl border border-zinc-200/80 bg-white lg:col-span-5" />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs lg:col-span-7"
          >
            {/* Details section */}
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Event Details
              </p>
              <div>
                <label htmlFor="event-title" className="block text-sm font-medium text-[#0F1115]">
                  Title
                </label>
                <input
                  id="event-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                  placeholder="Summer Rooftop Session"
                />
              </div>

              <div>
                <label
                  htmlFor="event-description"
                  className="block text-sm font-medium text-[#0F1115]"
                >
                  Description
                </label>
                <textarea
                  id="event-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                  placeholder="Short description shown on the catalog card."
                />
              </div>
            </div>

            {/* Schedule & venue section */}
            <div className="space-y-4 border-t border-zinc-100 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Schedule & Venue
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="event-venue" className="block text-sm font-medium text-[#0F1115]">
                    Venue
                  </label>
                  <input
                    id="event-venue"
                    type="text"
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                    placeholder="Skylight Hotel"
                  />
                </div>

                <div>
                  <label
                    htmlFor="event-starts-at"
                    className="block text-sm font-medium text-[#0F1115]"
                  >
                    Starts at
                  </label>
                  <input
                    id="event-starts-at"
                    type="datetime-local"
                    required
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-[#0F1115] transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                  />
                </div>
              </div>
            </div>

            {/* Tickets section */}
            <div className="space-y-4 border-t border-zinc-100 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Ticketing
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="event-price" className="block text-sm font-medium text-[#0F1115]">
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
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm tabular-nums text-[#0F1115] transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="event-capacity"
                    className="block text-sm font-medium text-[#0F1115]"
                  >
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
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm tabular-nums text-[#0F1115] transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-zinc-100 pt-5 sm:flex-row">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitWithStatus("PUBLISHED")}
                className="flex-1 rounded-xl bg-[#FF4D2A] px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98] disabled:opacity-50"
              >
                {submitting && status === "PUBLISHED" ? "Saving..." : "Save & Publish"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitWithStatus("DRAFT")}
                className="flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F1115] transition-all duration-150 hover:bg-zinc-50 active:scale-[0.98] disabled:opacity-50"
              >
                {submitting && status === "DRAFT" ? "Saving..." : "Save as Draft"}
              </button>
            </div>
          </form>

          {/* Live card preview */}
          <div className="lg:col-span-5">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Live Card Preview
            </p>
            <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-lg shadow-zinc-900/5">
              <div className="flex h-28 items-start justify-between bg-gradient-to-br from-[#FF4D2A] via-[#E63E1C] to-[#7C2D12] p-4">
                <div className="flex flex-col items-center justify-center rounded-lg bg-white px-2.5 py-1.5 leading-none text-[#0F1115] shadow-sm">
                  <span className="text-[10px] font-semibold text-zinc-500">{previewMonth}</span>
                  <span className="mt-0.5 text-sm font-bold tabular-nums">{previewDay}</span>
                </div>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  {status}
                </span>
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold tracking-tight text-[#0F1115]">
                    {title.trim() || "Untitled event"}
                  </h2>
                  <span className="text-sm font-bold tabular-nums text-[#0F1115]">
                    ${Number(price || 0).toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                  <MapPin className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
                  {venue.trim() || "Venue location"}
                </p>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                  {description.trim() || "Event description will appear here."}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs tabular-nums text-zinc-500">
                  <span>{Number(capacity) || 0} seats</span>
                  <span className="font-semibold text-[#10B981]">0% claimed</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full w-0 rounded-full bg-[#10B981]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
