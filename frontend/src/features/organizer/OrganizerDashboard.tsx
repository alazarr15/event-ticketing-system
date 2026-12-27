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
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1115] sm:text-3xl">
            Organizer Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manage drafts, publish live drops, and monitor sales and check-ins.
          </p>
        </div>

        <Link
          to="/organizer/events/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D2A] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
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
        {[
          {
            label: "Total Events",
            value: events.length,
            icon: Calendar,
            badge: "bg-zinc-100 text-[#0F1115]",
          },
          {
            label: "Tickets Sold",
            value: totals.sold,
            icon: Ticket,
            badge: "bg-[#FF4D2A]/10 text-[#FF4D2A]",
          },
          {
            label: "Checked In",
            value: totals.checkedIn,
            icon: CheckCircle2,
            badge: "bg-emerald-50 text-[#10B981]",
          },
        ].map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              style={{ animationDelay: `${idx * 55}ms` }}
              className="animate-fade-slide-up rounded-2xl border border-zinc-200/80 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-zinc-900/5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500">{stat.label}</span>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${stat.badge}`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-[#0F1115]">
                {loading ? "—" : stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Events list/table */}
      {loading ? (
        <div className="mt-6 space-y-2 rounded-2xl border border-zinc-200/80 bg-white p-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-[#0F1115]">No events created yet</p>
          <p className="mt-1 text-xs text-zinc-500">Create a draft or publish your first event.</p>
          <Link
            to="/organizer/events/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FF4D2A] px-5 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            Create Event
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 hidden overflow-hidden rounded-2xl border border-zinc-200/80 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200/80 bg-zinc-50 text-xs font-semibold text-zinc-500">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Sold / Capacity</th>
                  <th className="px-4 py-3.5 text-right">Checked In</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {events.map((event) => {
                  const pct = Math.min(
                    100,
                    Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
                  );
                  return (
                    <tr key={event.id} className="transition-colors hover:bg-zinc-50/80">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#0F1115]">{event.title}</p>
                        <p className="text-xs text-zinc-500">{event.venue}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                            event.status === "PUBLISHED"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {event.status === "PUBLISHED" && (
                            <span className="relative flex h-1.5 w-1.5">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            </span>
                          )}
                          {event.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs tabular-nums text-zinc-500">
                        {new Date(event.starts_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-4">
                        <div className="w-36">
                          <div className="flex justify-between text-xs tabular-nums">
                            <span className="font-medium text-[#0F1115]">
                              {event.tickets_sold} / {event.capacity}
                            </span>
                            <span className="text-zinc-400">{pct}%</span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ease-out ${
                                event.tickets_remaining / Math.max(1, event.capacity) <= 0.2
                                  ? "bg-[#F59E0B]"
                                  : "bg-[#10B981]"
                              }`}
                              style={{ width: `${Math.max(event.tickets_sold > 0 ? 4 : 0, pct)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right text-sm font-bold tabular-nums text-[#0F1115]">
                        {event.checked_in_count}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/organizer/events/new?id=${event.id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-[#0F1115] transition-all duration-150 hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98]"
                          >
                            <Pencil className="h-3 w-3" strokeWidth={1.75} />
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={updatingId === event.id}
                            onClick={() => void togglePublish(event)}
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50 ${
                              event.status === "PUBLISHED"
                                ? "border border-zinc-200 bg-white text-zinc-600 hover:text-[#0F1115]"
                                : "bg-[#0F1115] text-white hover:bg-[#FF4D2A]"
                            }`}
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
                  className="rounded-2xl border border-zinc-200/80 bg-white p-4 transition-all duration-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-[#0F1115]">{event.title}</h2>
                      <p className="text-xs text-zinc-500">
                        {event.venue} · {new Date(event.starts_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        event.status === "PUBLISHED"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {event.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs tabular-nums text-zinc-500">
                    <span>
                      Sold: <strong className="text-[#0F1115]">{event.tickets_sold}</strong> /{" "}
                      {event.capacity}
                    </span>
                    <span>
                      Checked in:{" "}
                      <strong className="text-[#10B981]">{event.checked_in_count}</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-[#10B981] transition-all duration-500"
                      style={{ width: `${Math.max(event.tickets_sold > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/organizer/events/new?id=${event.id}`}
                      className="flex-1 rounded-full border border-zinc-200 py-1.5 text-center text-xs font-semibold text-[#0F1115] active:scale-[0.98]"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      disabled={updatingId === event.id}
                      onClick={() => void togglePublish(event)}
                      className="flex-1 rounded-full bg-[#0F1115] py-1.5 text-xs font-semibold text-white active:scale-[0.98] disabled:opacity-50"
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
