import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
      capacity: acc.capacity + ev.capacity,
      sold: acc.sold + ev.tickets_sold,
      checkedIn: acc.checkedIn + ev.checked_in_count,
    }),
    { capacity: 0, sold: 0, checkedIn: 0 }
  );

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Organizer Dashboard</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Manage your events, publishing status, ticket sales, and live check-ins.
          </p>
        </div>
        <Link
          to="/organizer/events/new"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          New Event
        </Link>
      </div>

      {error && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Dashboard error" message={error} />
        </div>
      )}

      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-xs text-neutral-500">Total Capacity</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900">{totals.capacity}</p>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-xs text-neutral-500">Tickets Sold</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900">{totals.sold}</p>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-xs text-neutral-500">Checked In</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900">{totals.checkedIn}</p>
        </div>
      </div>

      {loading ? (
        <p className="mt-8 text-sm text-neutral-500">Loading your events...</p>
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-neutral-300 p-8 text-center">
          <p className="text-sm text-neutral-600">You haven&apos;t created any events yet.</p>
          <Link
            to="/organizer/events/new"
            className="mt-3 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Create your first event
          </Link>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Capacity</th>
                <th className="px-4 py-3 text-right">Sold</th>
                <th className="px-4 py-3 text-right">Remaining</th>
                <th className="px-4 py-3 text-right">Checked In</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-neutral-50/70">
                  <td className="px-4 py-3">
                    <p className="font-medium text-neutral-900">{event.title}</p>
                    <p className="text-xs text-neutral-500">
                      {event.venue} · {new Date(event.starts_at).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${
                        event.status === "PUBLISHED"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {event.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{event.capacity}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{event.tickets_sold}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{event.tickets_remaining}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium">
                    {event.checked_in_count}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-3">
                      <Link
                        to={`/organizer/events/new?id=${event.id}`}
                        className="text-xs font-medium text-neutral-700 underline hover:text-neutral-900"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={updatingId === event.id}
                        onClick={() => void togglePublish(event)}
                        className="text-xs font-medium text-neutral-900 underline disabled:opacity-50"
                      >
                        {event.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
