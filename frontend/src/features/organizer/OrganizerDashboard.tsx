import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CheckCircle2, Pencil, Plus, Ticket } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { apiRequest } from "../../lib/apiClient";
import type { EventItem } from "../../types/api";

export function OrganizerDashboard() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<EventItem[]>("/events/mine/");
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load your events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const togglePublish = async (event: EventItem) => {
    const nextStatus = event.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setUpdatingId(event.id);
    setError(null);
    try {
      const updated = await apiRequest<EventItem>(`/events/${event.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update event status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const totals = events.reduce(
    (acc, ev) => ({
      sold: acc.sold + ev.tickets_sold,
      checkedIn: acc.checkedIn + ev.checked_in_count,
    }),
    { sold: 0, checkedIn: 0 }
  );

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">
            Organizer Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Manage drafts, publishing status, ticket sales, and live check-ins.
          </p>
        </div>

        <Link
          to="/organizer/events/new"
          className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#292524]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          New Event
        </Link>
      </div>

      {error && (
        <div className="mt-5">
          <StatusBanner tone="error" title="Dashboard error" message={error} />
        </div>
      )}

      {/* 3 KPI Stat Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#57534E]">
            <span className="text-xs font-medium">Total Events</span>
            <Calendar className="h-4 w-4 text-[#A8A29E]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-[#111111]">
            {events.length}
          </p>
        </div>

        <div className="rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#57534E]">
            <span className="text-xs font-medium">Tickets Sold</span>
            <Ticket className="h-4 w-4 text-[#A8A29E]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-[#111111]">
            {totals.sold}
          </p>
        </div>

        <div className="rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#57534E]">
            <span className="text-xs font-medium">Checked In</span>
            <CheckCircle2 className="h-4 w-4 text-[#059669]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-[#111111]">
            {totals.checkedIn}
          </p>
        </div>
      </div>

      {/* Events list/table */}
      {loading ? (
        <div className="mt-6 h-48 animate-pulse rounded-lg border border-[#E7E5E4] bg-white" />
      ) : events.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-[#E7E5E4] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#111111]">No events created yet</p>
          <p className="mt-1 text-xs text-[#57534E]">Create a draft or publish your first event.</p>
          <Link
            to="/organizer/events/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#292524]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Create Event
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 hidden overflow-hidden rounded-lg border border-[#E7E5E4] bg-white shadow-xs md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7E5E4] bg-[#FAF9F6] text-xs font-medium text-[#57534E]">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Sold / Capacity</th>
                  <th className="px-4 py-3 text-right">Checked In</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4]">
                {events.map((event) => {
                  const pct = Math.min(
                    100,
                    Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
                  );
                  return (
                    <tr key={event.id} className="transition-colors hover:bg-[#FAF9F6]/60">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#111111]">{event.title}</p>
                        <p className="text-xs text-[#57534E]">{event.venue}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            event.status === "PUBLISHED"
                              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                              : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                          }`}
                        >
                          {event.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-[#57534E]">
                        {new Date(event.starts_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="w-32">
                          <p className="text-xs tabular-nums text-[#111111]">
                            {event.tickets_sold} / {event.capacity}
                          </p>
                          <div className="mt-1 h-1 overflow-hidden rounded-full bg-stone-100">
                            <div
                              className="h-full rounded-full bg-[#059669]"
                              style={{ width: `${Math.max(event.tickets_sold > 0 ? 3 : 0, pct)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm font-medium tabular-nums text-[#111111]">
                        {event.checked_in_count}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/organizer/events/new?id=${event.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E7E5E4] bg-white px-2.5 py-1 text-xs font-medium text-[#111111] transition-colors hover:bg-stone-50"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={updatingId === event.id}
                            onClick={() => void togglePublish(event)}
                            className="rounded-md border border-[#E7E5E4] bg-white px-2.5 py-1 text-xs font-medium text-[#57534E] transition-colors hover:text-[#111111] disabled:opacity-50"
                          >
                            {event.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-6 grid gap-3 md:hidden">
            {events.map((event) => {
              const pct = Math.min(
                100,
                Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
              );
              return (
                <article
                  key={event.id}
                  className="rounded-lg border border-[#E7E5E4] bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#111111]">{event.title}</h2>
                      <p className="text-xs text-[#57534E]">
                        {event.venue} · {new Date(event.starts_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                        event.status === "PUBLISHED"
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                          : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                      }`}
                    >
                      {event.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs tabular-nums text-[#57534E]">
                    <span>
                      Sold: <strong className="text-[#111111]">{event.tickets_sold}</strong> /{" "}
                      {event.capacity}
                    </span>
                    <span>
                      Checked in: <strong className="text-[#111111]">{event.checked_in_count}</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-[#059669]"
                      style={{ width: `${Math.max(event.tickets_sold > 0 ? 3 : 0, pct)}%` }}
                    />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/organizer/events/new?id=${event.id}`}
                      className="flex-1 rounded-md border border-[#E7E5E4] py-1.5 text-center text-xs font-medium text-[#111111]"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      disabled={updatingId === event.id}
                      onClick={() => void togglePublish(event)}
                      className="flex-1 rounded-md bg-[#111111] py-1.5 text-xs font-medium text-white disabled:opacity-50"
                    >
                      {event.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
