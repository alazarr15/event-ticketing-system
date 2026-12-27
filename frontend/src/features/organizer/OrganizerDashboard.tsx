import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Pencil, Plus, Ticket, Users, CheckCircle2, TrendingUp } from "lucide-react";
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

  const fillRate = totals.capacity > 0 ? Math.round((totals.sold / totals.capacity) * 100) : 0;

  return (
    <section>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF4D29]">
            evtick studio
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-[-0.03em] text-[#111110]">
            Organizer Dashboard
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Track sell-through, manage drafts, and monitor live gate check-ins.
          </p>
        </div>

        <Link
          to="/organizer/events/new"
          className="inline-flex items-center gap-2 rounded-full bg-[#111110] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF4D29]"
        >
          <Plus className="h-4 w-4" />
          New Event
        </Link>
      </div>

      {error && (
        <div className="mt-5">
          <StatusBanner tone="error" title="Dashboard error" message={error} />
        </div>
      )}

      {/* KPI cards */}
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E7E4DF] bg-white p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-medium">Total Capacity</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-[#111110]">{totals.capacity}</p>
        </div>

        <div className="rounded-2xl border border-[#E7E4DF] bg-white p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-medium">Tickets Sold</span>
            <Ticket className="h-4 w-4 text-[#FF4D29]" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-[#111110]">{totals.sold}</p>
        </div>

        <div className="rounded-2xl border border-[#E7E4DF] bg-white p-5">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-medium">Fill Rate</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-[#111110]">{fillRate}%</p>
        </div>

        <div className="rounded-2xl bg-[#111110] p-5 text-white shadow-md">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium">Checked In</span>
            <CheckCircle2 className="h-4 w-4 text-[#FF4D29]" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-white">{totals.checkedIn}</p>
        </div>
      </div>

      {/* Events list */}
      {loading ? (
        <div className="mt-7 h-56 animate-pulse rounded-2xl border border-[#E7E4DF] bg-white" />
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-[#D8D4CE] bg-white p-12 text-center">
          <p className="text-base font-bold text-[#111110]">No events yet</p>
          <p className="mt-1 text-sm text-neutral-500">Create your first draft or publish live.</p>
          <Link
            to="/organizer/events/new"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#111110] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF4D29]"
          >
            <Plus className="h-4 w-4" />
            Create event
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="mt-7 hidden overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7E4DF] bg-[#FAF9F7] text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Progress</th>
                  <th className="px-4 py-3.5 text-right">Remaining</th>
                  <th className="px-4 py-3.5 text-right">Checked In</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {events.map((event) => {
                  const pct = Math.min(
                    100,
                    Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
                  );
                  return (
                    <tr key={event.id} className="transition hover:bg-[#FAF9F7]/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#111110]">{event.title}</p>
                        <p className="text-xs text-neutral-500">
                          {event.venue} · {new Date(event.starts_at).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            event.status === "PUBLISHED"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              event.status === "PUBLISHED" ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                          />
                          {event.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="w-36">
                          <div className="flex justify-between font-mono text-xs text-neutral-600">
                            <span>
                              {event.tickets_sold}/{event.capacity}
                            </span>
                            <span>{pct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                            <div
                              className="h-full rounded-full bg-[#FF4D29] transition-all duration-700"
                              style={{ width: `${Math.max(event.tickets_sold > 0 ? 4 : 0, pct)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right font-mono tabular-nums text-neutral-700">
                        {event.tickets_remaining}
                      </td>
                      <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums text-[#111110]">
                        {event.checked_in_count}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/organizer/events/new?id=${event.id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E7E4DF] bg-white px-3 py-1 text-xs font-semibold text-neutral-700 transition hover:border-[#111110] hover:text-[#111110]"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={updatingId === event.id}
                            onClick={() => void togglePublish(event)}
                            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                              event.status === "PUBLISHED"
                                ? "border border-[#E7E4DF] bg-[#FAF9F7] text-neutral-700 hover:border-amber-400"
                                : "bg-[#111110] text-white hover:bg-[#FF4D29]"
                            }`}
                          >
                            {event.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                            {event.status === "DRAFT" && <ArrowUpRight className="h-3 w-3" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="mt-6 grid gap-4 md:hidden">
            {events.map((event) => {
              const pct = Math.min(
                100,
                Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
              );
              return (
                <article
                  key={event.id}
                  className="rounded-2xl border border-[#E7E4DF] bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-bold text-[#111110]">{event.title}</h2>
                      <p className="text-xs text-neutral-500">{event.venue}</p>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        event.status === "PUBLISHED"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {event.status}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#FAF9F7] p-3 text-center font-mono text-xs">
                    <div>
                      <p className="font-bold text-[#111110]">
                        {event.tickets_sold}/{event.capacity}
                      </p>
                      <p className="font-sans text-[10px] text-neutral-500">Sold</p>
                    </div>
                    <div>
                      <p className="font-bold text-[#111110]">{event.tickets_remaining}</p>
                      <p className="font-sans text-[10px] text-neutral-500">Left</p>
                    </div>
                    <div>
                      <p className="font-bold text-[#FF4D29]">{event.checked_in_count}</p>
                      <p className="font-sans text-[10px] text-neutral-500">Checked in</p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                    <div className="h-full rounded-full bg-[#FF4D29]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/organizer/events/new?id=${event.id}`}
                      className="flex-1 rounded-full border border-[#E7E4DF] py-2 text-center text-xs font-semibold text-[#111110]"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      disabled={updatingId === event.id}
                      onClick={() => void togglePublish(event)}
                      className="flex-1 rounded-full bg-[#111110] py-2 text-xs font-semibold text-white disabled:opacity-50"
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
