import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, QrCode, ShieldAlert } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { apiRequest } from "../../lib/apiClient";
import type { CheckInResult, EventItem } from "../../types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

interface ScanHistoryEntry extends CheckInResult {
  timestamp: string;
  httpStatus: number;
  eventTitle?: string;
}

export function DoorScannerPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<ScanHistoryEntry | null>(null);
  const [scanKey, setScanKey] = useState(0);
  const [history, setHistory] = useState<ScanHistoryEntry[]>([]);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [eventCount, setEventCount] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<EventItem[]>("/events/")
      .then((data) => setEventCount(data.length))
      .catch(() => setEventCount(null));
  }, []);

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
        event_title?: string;
      };

      if (typeof data.allowed === "boolean" && typeof data.reason === "string") {
        const entry: ScanHistoryEntry = {
          allowed: data.allowed,
          reason: data.reason,
          ticket_code: data.ticket_code || trimmed,
          eventTitle: data.event_title,
          httpStatus: res.status,
          timestamp: new Date().toLocaleTimeString(),
        };
        setLastResult(entry);
        setScanKey((k) => k + 1);
        setHistory((prev) => [entry, ...prev].slice(0, 10));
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
    <section className="mx-auto max-w-xl py-2 sm:py-4">
      {/* High-contrast dark utility console */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-white shadow-lg shadow-zinc-900/10">
        <div className="relative overflow-hidden bg-[#0F1115] px-6 py-5 text-white">
          <div
            aria-hidden="true"
            className="animate-scan-line pointer-events-none absolute inset-x-0 h-[1.5px] bg-[#FF4D2A]/75 shadow-[0_0_8px_rgba(255,77,42,0.5)]"
          />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF4D2A] text-white">
                <QrCode className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold tracking-tight">Door Check-In</h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </span>
                    Scanner Ready
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Single-use ticket validator{eventCount !== null ? ` · ${eventCount} live events` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-right tabular-nums">
              <div>
                <p className="text-base font-bold text-[#10B981]">{admittedCount}</p>
                <p className="text-[10px] uppercase tracking-wider text-zinc-400">In</p>
              </div>
              <div className="h-6 w-px bg-zinc-700" />
              <div>
                <p className="text-base font-bold text-[#EF4444]">{rejectedCount}</p>
                <p className="text-[10px] uppercase tracking-wider text-zinc-400">Refused</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleScan} className="space-y-3 p-6">
          <label htmlFor="ticket-code" className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Ticket Code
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
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 font-mono text-lg font-medium uppercase tracking-wider text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
          />
          <button
            type="submit"
            disabled={submitting || !code.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF4D2A] px-4 py-3.5 text-sm font-bold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98] disabled:opacity-45"
          >
            {submitting && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            {submitting ? "Validating..." : "Validate & Admit"}
          </button>
        </form>
      </div>

      {networkError && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Scan error" message={networkError} />
        </div>
      )}

      {/* Animated Result Banner */}
      {lastResult && (
        <div
          key={scanKey}
          className={`mt-5 flex w-full items-center gap-4 rounded-2xl border p-5 ${
            lastResult.allowed
              ? "animate-admit-pulse border-emerald-500 bg-[#10B981] text-white"
              : "animate-scan-shake border-rose-500 bg-[#EF4444] text-white"
          }`}
          role="status"
        >
          {lastResult.allowed ? (
            <CheckCircle2 className="h-9 w-9 shrink-0" strokeWidth={2} />
          ) : (
            <ShieldAlert className="h-9 w-9 shrink-0" strokeWidth={2} />
          )}
          <div className="min-w-0">
            <p className="text-lg font-bold tracking-tight">
              {lastResult.allowed ? "ADMITTED" : `REJECTED — ${lastResult.reason}`}
            </p>
            <p className="mt-0.5 truncate font-mono text-xs text-white/90">
              {lastResult.eventTitle ? `${lastResult.eventTitle} · ` : ""}
              {lastResult.ticket_code} · HTTP {lastResult.httpStatus} · {lastResult.timestamp}
            </p>
          </div>
        </div>
      )}

      {/* Recent Scans Feed */}
      {history.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Recent Scans ({history.length})
          </h2>
          <div className="mt-2.5 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
            <ul className="divide-y divide-zinc-100">
              {history.map((item, idx) => (
                <li
                  key={`${item.ticket_code}-${item.timestamp}-${idx}`}
                  className="animate-fade-slide-up flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-semibold text-[#0F1115]">
                      {item.ticket_code}
                    </p>
                    <p className="text-[11px] tabular-nums text-zinc-400">{item.timestamp}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                      item.allowed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-rose-200 bg-rose-50 text-rose-700"
                    }`}
                  >
                    {item.allowed ? "ADMITTED" : item.reason}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
