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
      className: "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]",
    },
    USED: {
      label: "CHECKED IN",
      className: "border-[#E7E5E4] bg-stone-100 text-[#57534E]",
    },
    CANCELLED: {
      label: "CANCELLED",
      className: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
    },
  }[status];

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium tracking-wide ${config.className}`}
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
      window.setTimeout(() => setCopiedId((prev) => (prev === ticket.id ? null : prev)), 1800);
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
          <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">My Tickets</h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Show your QR code or copy the ticket code for door check-in.
          </p>
        </div>

        <Link
          to="/events"
          className="rounded-md border border-[#E7E5E4] bg-white px-3.5 py-2 text-sm font-medium text-[#111111] transition-colors hover:bg-stone-50"
        >
          Browse Events
        </Link>
      </div>

      {tickets.length > 0 && (
        <div className="mt-6 inline-flex rounded-md border border-[#E7E5E4] bg-white p-0.5">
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
              className={`rounded-sm px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                tab === key
                  ? "bg-[#111111] text-white"
                  : "text-[#57534E] hover:text-[#111111]"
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
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-lg border border-[#E7E5E4] bg-white" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-[#E7E5E4] bg-white p-12 text-center">
          <Ticket className="mx-auto h-6 w-6 text-[#A8A29E]" strokeWidth={1.75} />
          <p className="mt-3 text-sm font-medium text-[#111111]">No tickets yet</p>
          <p className="mt-1 text-xs text-[#57534E]">
            Purchase tickets from the catalog to see your passes here.
          </p>
          <Link
            to="/events"
            className="mt-4 inline-block rounded-md bg-[#111111] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#292524]"
          >
            Browse Events
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-[#E7E5E4] bg-white p-8 text-center text-sm text-[#57534E]">
          No tickets match this filter.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {filtered.map((ticket) => {
            const eventMeta = eventsById[ticket.event];
            const isUsed = ticket.status === "USED";

            return (
              <article
                key={ticket.id}
                className="flex flex-col overflow-hidden rounded-lg border border-[#E7E5E4] bg-white shadow-xs sm:flex-row"
              >
                {/* Left boarding-pass details */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-semibold tracking-tight text-[#111111]">
                        {ticket.event_title}
                      </h2>
                      <StatusBadge status={ticket.status} />
                    </div>

                    <dl className="mt-3 space-y-1.5 text-xs text-[#57534E]">
                      {eventMeta?.starts_at && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#A8A29E]" strokeWidth={1.75} />
                          <dd>{new Date(eventMeta.starts_at).toLocaleString()}</dd>
                        </div>
                      )}
                      {eventMeta?.venue && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A8A29E]" strokeWidth={1.75} />
                          <dd>{eventMeta.venue}</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="mt-5 border-t border-[#E7E5E4] pt-3">
                    {ticket.checked_in_at ? (
                      <p className="text-xs text-[#57534E]">
                        Checked in {new Date(ticket.checked_in_at).toLocaleString()}
                      </p>
                    ) : (
                      <p className="text-xs text-[#A8A29E]">Single-use admission pass</p>
                    )}
                  </div>
                </div>

                {/* Perforated divider */}
                <div className="hidden w-px border-l border-dashed border-[#E7E5E4] sm:block" />
                <div className="border-t border-dashed border-[#E7E5E4] sm:hidden" />

                {/* Right QR stub */}
                <div className="flex flex-col items-center justify-center bg-[#FAF9F6] p-5 sm:w-48">
                  <div className="rounded-md border border-[#E7E5E4] bg-white p-2.5">
                    <QRCodeSVG
                      value={ticket.code}
                      size={104}
                      level="M"
                      fgColor={isUsed ? "#78716C" : "#111111"}
                    />
                  </div>
                  <p className="mt-2.5 font-mono text-xs font-medium tracking-wider text-[#111111]">
                    {ticket.code}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopy(ticket)}
                    className="mt-2 inline-flex items-center gap-1 rounded-md border border-[#E7E5E4] bg-white px-2.5 py-1 text-xs font-medium text-[#111111] transition-colors hover:bg-stone-50"
                  >
                    {copiedId === ticket.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} />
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
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
