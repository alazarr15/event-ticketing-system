import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Link } from "react-router-dom";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { apiRequest } from "../../lib/apiClient";
import type { TicketItem } from "../../types/api";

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
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}

export function MyTicketsPage() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Tickets</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Show your QR code or ticket code at the venue entrance for single-use check-in.
          </p>
        </div>
        <Link
          to="/"
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
        >
          Browse Events
        </Link>
      </div>

      {error && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Could not load tickets" message={error} />
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-neutral-500">Loading your tickets...</p>
      ) : tickets.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-neutral-300 p-8 text-center">
          <p className="text-sm text-neutral-600">You don&apos;t have any tickets yet.</p>
          <Link
            to="/"
            className="mt-3 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Find an event
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {tickets.map((ticket) => (
            <article
              key={ticket.id}
              className="flex flex-col items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-start"
            >
              <div className="w-full space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold text-neutral-900">{ticket.event_title}</h2>
                  <StatusBadge status={ticket.status} />
                </div>

                <div>
                  <p className="text-xs text-neutral-500">Ticket code</p>
                  <p className="font-mono text-sm font-semibold tracking-wide text-neutral-900">
                    {ticket.code}
                  </p>
                </div>

                {ticket.checked_in_at && (
                  <p className="text-xs text-neutral-500">
                    Checked in: {new Date(ticket.checked_in_at).toLocaleString()}
                  </p>
                )}
              </div>

              <div className="shrink-0 rounded-lg border border-neutral-200 bg-white p-2">
                <QRCodeSVG value={ticket.code} size={112} level="M" />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
