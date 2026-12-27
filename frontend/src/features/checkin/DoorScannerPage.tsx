import React, { useRef, useState } from "react";
import { CheckCircle2, QrCode, ShieldAlert } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import type { CheckInResult } from "../../types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

interface ScanHistoryEntry extends CheckInResult {
  timestamp: string;
  httpStatus: number;
}

export function DoorScannerPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<ScanHistoryEntry | null>(null);
  const [history, setHistory] = useState<ScanHistoryEntry[]>([]);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const admittedCount = history.filter((h) => h.allowed).length;
  const rejectedCount = history.filter((h) => !h.allowed).length;

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setNetworkError(null);
    try {
      const token = localStorage.getItem("access_token");
      const res = await fetch(`${API_BASE}/checkin/scan/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ code: trimmed }),
      });

      const data = (await res.json().catch(() => ({}))) as Partial<CheckInResult> & {
        detail?: string;
      };

      if (typeof data.allowed === "boolean" && typeof data.reason === "string") {
        const entry: ScanHistoryEntry = {
          allowed: data.allowed,
          reason: data.reason,
          ticket_code: data.ticket_code || trimmed,
          httpStatus: res.status,
          timestamp: new Date().toLocaleTimeString(),
        };
        setLastResult(entry);
        setHistory((prev) => [entry, ...prev].slice(0, 12));
        setCode("");
      } else {
        setNetworkError(data.detail || `Unexpected response (${res.status}).`);
      }
    } catch (err) {
      setNetworkError(err instanceof Error ? err.message : "Could not reach check-in server.");
    } finally {
      setSubmitting(false);
      inputRef.current?.focus();
    }
  };

  return (
    <section className="mx-auto max-w-lg">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">
          evtick gate console
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-[-0.03em] text-[#111110]">
          Door Check-In
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Validate single-use ticket codes instantly with full audit logging.
        </p>
      </div>

      {/* Session counters */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
          <p className="font-mono text-2xl font-bold text-emerald-900">{admittedCount}</p>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Admitted
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-center">
          <p className="font-mono text-2xl font-bold text-rose-900">{rejectedCount}</p>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
            Rejected
          </p>
        </div>
      </div>

      {/* Dark scanner console card */}
      <form
        onSubmit={handleScan}
        className="mt-5 overflow-hidden rounded-3xl border border-[#111110] bg-[#111110] p-6 text-white shadow-2xl"
      >
        {/* Visual viewfinder bar */}
        <div className="relative flex h-24 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/5">
          <QrCode className="h-10 w-10 text-white/30" />
          <div
            aria-hidden="true"
            className="animate-scan-beam pointer-events-none absolute inset-x-4 h-0.5 rounded-full bg-[#FF4D29] shadow-[0_0_12px_#FF4D29]"
          />
          <span className="absolute bottom-2 right-3 font-mono text-[10px] uppercase tracking-widest text-white/50">
            Ready to validate
          </span>
        </div>

        <div className="mt-5">
          <label htmlFor="ticket-code" className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Enter or scan ticket code
          </label>
          <input
            ref={inputRef}
            id="ticket-code"
            type="text"
            autoFocus
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="TKT-XXXXXXXXXXXX"
            className="mt-2 w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 font-mono text-lg uppercase tracking-wider text-white placeholder:text-white/30 focus:border-[#FF4D29] focus:outline-none focus:ring-2 focus:ring-[#FF4D29]/30"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !code.trim()}
          className="mt-4 w-full rounded-full bg-[#FF4D29] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#FF4D29]/25 transition hover:bg-[#ff5f3f] disabled:opacity-45"
        >
          {submitting ? "Validating..." : "Validate & Check In"}
        </button>
      </form>

      {networkError && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Scan error" message={networkError} />
        </div>
      )}

      {/* High-impact admission result */}
      {lastResult && (
        <div
          key={`${lastResult.ticket_code}-${lastResult.timestamp}`}
          className={`animate-status-flash mt-5 flex items-center gap-4 rounded-2xl border p-5 shadow-md ${
            lastResult.allowed
              ? "border-emerald-300 bg-emerald-600 text-white"
              : "border-rose-300 bg-rose-600 text-white"
          }`}
          role="status"
        >
          {lastResult.allowed ? (
            <CheckCircle2 className="h-10 w-10 shrink-0" />
          ) : (
            <ShieldAlert className="h-10 w-10 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-lg font-extrabold tracking-tight">
              {lastResult.allowed ? "ADMITTED" : `REJECTED · ${lastResult.reason}`}
            </p>
            <p className="truncate font-mono text-xs text-white/90">
              {lastResult.ticket_code} · HTTP {lastResult.httpStatus} · {lastResult.timestamp}
            </p>
          </div>
        </div>
      )}

      {/* Recent Scans */}
      {history.length > 0 && (
        <div className="mt-7">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">
            Recent Scans ({history.length})
          </h2>
          <ul className="mt-2.5 divide-y divide-[#E7E4DF] overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white">
            {history.map((item, idx) => (
              <li
                key={`${item.ticket_code}-${item.timestamp}-${idx}`}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold text-[#111110]">
                    {item.ticket_code}
                  </p>
                  <p className="text-[11px] text-neutral-500">{item.timestamp}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    item.allowed
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-rose-50 text-rose-800"
                  }`}
                >
                  {item.allowed ? "ADMITTED" : item.reason}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
