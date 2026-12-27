import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Link } from "react-router-dom";
import { Calendar, Check, Copy, MapPin, Ticket } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { apiRequest } from "../../lib/apiClient";
import type { EventItem, TicketItem } from "../../types/api";

type FilterTab = "ALL" | "VALID" | "USED";

function StatusBadge({ status }: { status: TicketItem["status"] }) {
  const config = {
    VALID: {
      label: "ACTIVE",
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    },
    USED: {
      label: "CHECKED IN",
      className: "border-zinc-200 bg-zinc-100 text-zinc-600",
    },
    CANCELLED: {
      label: "CANCELLED",
      className: "border-rose-200 bg-rose-50 text-rose-700",
    },
  }[status];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${config.className}`}
    >
      {config.label}
    </span>
  );
}

export function MyTicketsPage() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [eventsById, setEventsById] = useState<Record<string, EventItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ticketData, eventData] = await Promise.all([
        apiRequest<TicketItem[]>("/tickets/mine/"),
        apiRequest<EventItem[]>("/events/").catch(() => [] as EventItem[]),
      ]);
      setTickets(ticketData);
      const map: Record<string, EventItem> = {};
      for (const ev of eventData) {
        map[ev.id] = ev;
      }
      setEventsById(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tickets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    if (tab === "ALL") return tickets;
    return tickets.filter((t) => t.status === tab);
  }, [tickets, tab]);

  const handleCopy = async (ticket: TicketItem) => {
    try {
      await navigator.clipboard.writeText(ticket.code);
      setCopiedId(ticket.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === ticket.id ? null : prev)), 1500);
    } catch {
      // Clipboard API unavailable; ignore gracefully.
    }
  };

  const activeCount = tickets.filter((t) => t.status === "VALID").length;
  const usedCount = tickets.filter((t) => t.status === "USED").length;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1115] sm:text-3xl">
            My Tickets
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Your digital passes — copy any code to test Door Check-In in one click.
          </p>
        </div>

        <Link
          to="/events"
          className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F1115] transition-all duration-150 hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98]"
        >
          Browse Events
        </Link>
      </div>

      {tickets.length > 0 && (
        <div className="mt-6 inline-flex rounded-full border border-zinc-200/80 bg-white p-1">
          {(
            [
              ["ALL", `All (${tickets.length})`],
              ["VALID", `Active (${activeCount})`],
              ["USED", `Checked In (${usedCount})`],
            ] as [FilterTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold tabular-nums transition-all duration-150 active:scale-[0.98] ${
                tab === key
                  ? "bg-[#0F1115] text-white"
                  : "text-zinc-600 hover:text-[#0F1115]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-5">
          <StatusBanner tone="error" title="Could not load tickets" message={error} />
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-zinc-200/80 bg-white"
            />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-6 w-6 text-zinc-400" strokeWidth={1.75} />
          <p className="mt-3 text-sm font-semibold text-[#0F1115]">No tickets yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Grab a ticket from Live Events to see your digital pass here.
          </p>
          <Link
            to="/events"
            className="mt-4 inline-block rounded-full bg-[#FF4D2A] px-5 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98]"
          >
            Browse Events
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
          No tickets match this filter.
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {filtered.map((ticket, idx) => {
            const eventMeta = eventsById[ticket.event];
            const isUsed = ticket.status === "USED";
            const isCopied = copiedId === ticket.id;

            return (
              <article
                key={ticket.id}
                style={{ animationDelay: `${idx * 50}ms` }}
                className="animate-fade-slide-up relative flex overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-900/5"
              >
                {/* Left coral / dark-ink accent strip */}
                <div
                  className={`w-1.5 shrink-0 ${
                    isUsed
                      ? "bg-[#0F1115]"
                      : ticket.status === "CANCELLED"
                        ? "bg-[#EF4444]"
                        : "bg-[#FF4D2A]"
                  }`}
                />

                <div className="flex flex-1 flex-col sm:flex-row">
                  {/* Left event details */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-base font-bold tracking-tight text-[#0F1115]">
                          {ticket.event_title}
                        </h2>
                        <StatusBadge status={ticket.status} />
                      </div>

                      <dl className="mt-3 space-y-1.5 text-xs text-zinc-500">
                        {eventMeta?.starts_at && (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-400" strokeWidth={1.75} />
                            <dd>{new Date(eventMeta.starts_at).toLocaleString()}</dd>
                          </div>
                        )}
                        {eventMeta?.venue && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" strokeWidth={1.75} />
                            <dd>{eventMeta.venue}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="mt-5 border-t border-zinc-100 pt-3">
                      {ticket.checked_in_at ? (
                        <p className="text-xs text-zinc-500">
                          Checked in {new Date(ticket.checked_in_at).toLocaleString()}
                        </p>
                      ) : (
                        <p className="text-xs text-zinc-400">Single-use entry pass</p>
                      )}
                    </div>
                  </div>

                  {/* Semicircular ticket notches + dashed divider */}
                  <div className="relative hidden w-px border-l border-dashed border-zinc-300 sm:block">
                    <span className="absolute -top-2.5 -left-2.5 h-5 w-5 rounded-full border border-zinc-200/80 bg-[#F8F8F7]" />
                    <span className="absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full border border-zinc-200/80 bg-[#F8F8F7]" />
                  </div>
                  <div className="border-t border-dashed border-zinc-300 sm:hidden" />

                  {/* Right QR stub */}
                  <div className="flex flex-col items-center justify-center bg-zinc-50/70 p-5 sm:w-48">
                    <div className="rounded-xl border border-zinc-200 bg-white p-2.5">
                      <QRCodeSVG
                        value={ticket.code}
                        size={104}
                        level="M"
                        fgColor={isUsed ? "#71717A" : "#0F1115"}
                      />
                    </div>
                    <p className="mt-2.5 font-mono text-xs font-semibold tracking-wider text-[#0F1115]">
                      {ticket.code}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopy(ticket)}
                      className={`mt-2 inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                        isCopied
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-zinc-200 bg-white text-[#0F1115] hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Copy Code
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
