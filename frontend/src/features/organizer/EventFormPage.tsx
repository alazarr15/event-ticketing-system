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
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] transition-colors hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Back to Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#111111]">
          {isEditing ? "Edit Event" : "Create Event"}
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Configure event details and save as a private draft or publish immediately.
        </p>
      </div>

      {error && (
        <div className="mt-5">
          <StatusBanner tone="error" title="Could not save event" message={error} />
        </div>
      )}

      {loading ? (
        <div className="mt-6 h-72 animate-pulse rounded-lg border border-[#E7E5E4] bg-white" />
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-lg border border-[#E7E5E4] bg-white p-6 shadow-xs lg:col-span-7"
          >
            <div>
              <label htmlFor="event-title" className="block text-sm font-medium text-[#111111]">
                Title
              </label>
              <input
                id="event-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                placeholder="Addis Design Symposium"
              />
            </div>

            <div>
              <label htmlFor="event-description" className="block text-sm font-medium text-[#111111]">
                Description
              </label>
              <textarea
                id="event-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                placeholder="Brief summary shown on the catalog card."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="event-venue" className="block text-sm font-medium text-[#111111]">
                  Venue
                </label>
                <input
                  id="event-venue"
                  type="text"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                  placeholder="Skylight Hotel"
                />
              </div>

              <div>
                <label htmlFor="event-starts-at" className="block text-sm font-medium text-[#111111]">
                  Starts at
                </label>
                <input
                  id="event-starts-at"
                  type="datetime-local"
                  required
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="event-price" className="block text-sm font-medium text-[#111111]">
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
                  className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm tabular-nums text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                />
              </div>

              <div>
                <label htmlFor="event-capacity" className="block text-sm font-medium text-[#111111]">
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
                  className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm tabular-nums text-[#111111] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-[#E7E5E4] pt-5 sm:flex-row">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitWithStatus("PUBLISHED")}
                className="flex-1 rounded-md bg-[#111111] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#292524] disabled:opacity-50"
              >
                {submitting && status === "PUBLISHED" ? "Saving..." : "Save & Publish"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitWithStatus("DRAFT")}
                className="flex-1 rounded-md border border-[#E7E5E4] bg-white px-4 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:bg-stone-50 disabled:opacity-50"
              >
                {submitting && status === "DRAFT" ? "Saving..." : "Save as Draft"}
              </button>
            </div>
          </form>

          {/* Editorial card preview */}
          <div className="lg:col-span-5">
            <p className="mb-2.5 text-xs font-medium text-[#57534E]">Catalog Preview</p>
            <div className="rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md border border-[#E7E5E4] bg-[#FAF9F6] leading-none">
                  <span className="text-[10px] font-medium text-[#57534E]">{previewMonth}</span>
                  <span className="mt-0.5 text-base font-semibold tabular-nums text-[#111111]">
                    {previewDay}
                  </span>
                </div>
                <span className="text-base font-semibold tabular-nums text-[#111111]">
                  ${Number(price || 0).toFixed(2)}
                </span>
              </div>

              <h2 className="mt-4 text-base font-semibold tracking-tight text-[#111111]">
                {title.trim() || "Untitled event"}
              </h2>
              <p className="mt-1 flex items-center gap-1 text-xs text-[#57534E]">
                <MapPin className="h-3.5 w-3.5 text-[#A8A29E]" strokeWidth={1.75} />
                {venue.trim() || "Venue location"}
              </p>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
                {description.trim() || "Event description will appear here."}
              </p>

              <div className="mt-5 flex items-center justify-between text-xs tabular-nums">
                <span className="text-[#57534E]">{Number(capacity) || 0} capacity</span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                    status === "PUBLISHED"
                      ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                      : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                  }`}
                >
                  {status}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
