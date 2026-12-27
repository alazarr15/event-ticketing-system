import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Copy, Ticket } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { apiRequest } from "../../lib/apiClient";
import type { TicketItem } from "../../types/api";

type FilterTab = "ALL" | "VALID" | "USED";

function StatusBadge({ status }: { status: TicketItem["status"] }) {
  const config = {
    VALID: {
      label: "Active",
      className: "bg-emerald-50 text-emerald-800 border-emerald-200",
    },
    USED: {
      label: "Checked In",
      className: "bg-neutral-100 text-neutral-700 border-neutral-300",
    },
    CANCELLED: {
      label: "Cancelled",
      className: "bg-rose-50 text-rose-800 border-rose-200",
    },
  }[status];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${config.className}`}
    >
      {config.label}
    </span>
  );
}

export function MyTicketsPage() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<TicketItem[]>("/tickets/mine/");
      setTickets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tickets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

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
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF4D29]">
            evtick wallet
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-[-0.03em] text-[#111110]">
            My Tickets
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Present your QR pass or copy the ticket code for single-use gate admission.
          </p>
        </div>

        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-full border border-[#E7E4DF] bg-white px-4 py-2 text-sm font-semibold text-[#111110] transition hover:border-[#111110]"
        >
          Browse Events
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Filter pills */}
      {tickets.length > 0 && (
        <div className="mt-6 inline-flex rounded-full border border-[#E7E4DF] bg-white p-1">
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
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                tab === key
                  ? "bg-[#111110] text-white"
                  : "text-neutral-600 hover:text-[#111110]"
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
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-[#E7E4DF] bg-white" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-[#D8D4CE] bg-white p-12 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF9F7] text-[#FF4D29] ring-1 ring-[#E7E4DF]">
            <Ticket className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#111110]">Your wallet is empty</h2>
          <p className="mt-1 text-sm text-neutral-500">Grab a ticket to see your QR pass here.</p>
          <Link
            to="/events"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#111110] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF4D29]"
          >
            Explore events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#D8D4CE] bg-white p-8 text-center text-sm text-neutral-500">
          No tickets in this tab yet.
        </div>
      ) : (
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {filtered.map((ticket) => {
            const isUsed = ticket.status === "USED";
            return (
              <article
                key={ticket.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-300 sm:flex-row ${
                  isUsed
                    ? "border-[#E7E4DF] opacity-85"
                    : "border-[#E7E4DF] hover:-translate-y-1 hover:border-[#111110]/25 hover:shadow-[0_18px_40px_-20px_rgba(17,17,16,0.2)]"
                }`}
              >
                {/* Left details */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FF4D29]">
                        evtick pass
                      </span>
                      <StatusBadge status={ticket.status} />
                    </div>
                    <h2 className="mt-2.5 text-lg font-bold tracking-tight text-[#111110]">
                      {ticket.event_title}
                    </h2>
                  </div>

                  <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-neutral-100 pt-3">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                        Ticket code
                      </p>
                      <p className="font-mono text-sm font-semibold tracking-wider text-[#111110]">
                        {ticket.code}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopy(ticket)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E4DF] bg-[#FAF9F7] px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#111110] hover:text-[#111110]"
                    >
                      {copiedId === ticket.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  {ticket.checked_in_at && (
                    <p className="mt-2 text-xs text-neutral-500">
                      Checked in: {new Date(ticket.checked_in_at).toLocaleString()}
                    </p>
                  )}
                </div>

                {/* Perforated divider */}
                <div className="hidden w-px border-l border-dashed border-[#D8D4CE] sm:block" />
                <div className="border-t border-dashed border-[#D8D4CE] sm:hidden" />

                {/* Right QR stub */}
                <div className="flex flex-col items-center justify-center bg-[#FAF9F7] p-5 sm:w-44">
                  <div className="rounded-2xl border border-[#E7E4DF] bg-white p-2.5 shadow-xs">
                    <QRCodeSVG
                      value={ticket.code}
                      size={104}
                      level="M"
                      fgColor={isUsed ? "#737373" : "#111110"}
                    />
                  </div>
                  <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                    {isUsed ? "Redeemed" : "Scan at door"}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
