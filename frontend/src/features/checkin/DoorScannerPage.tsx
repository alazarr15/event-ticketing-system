import React, { useRef, useState } from "react";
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
    <section className="max-w-md mx-auto">
      <h1 className="text-2xl font-semibold tracking-tight">Door Check-In</h1>
      <p className="text-sm text-neutral-600 mt-1">
        Enter or scan a ticket code to validate single-use entry immediately.
      </p>

      <form onSubmit={handleScan} className="mt-6 space-y-3 rounded-xl border border-neutral-200 bg-white p-5">
        <div>
          <label htmlFor="ticket-code" className="block text-sm font-medium text-neutral-800">
            Ticket code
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
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2.5 font-mono text-base uppercase tracking-wide focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !code.trim()}
          className="w-full rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {submitting ? "Validating..." : "Validate & Check In"}
        </button>
      </form>

      {networkError && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Scan error" message={networkError} />
        </div>
      )}

      {lastResult && (
        <div className="mt-4">
          <StatusBanner
            tone={lastResult.allowed ? "success" : "error"}
            title={
              lastResult.allowed
                ? `ADMITTED — ${lastResult.ticket_code}`
                : `REJECTED (${lastResult.reason}) — ${lastResult.ticket_code}`
            }
            message={
              lastResult.allowed
                ? `Checked in at ${lastResult.timestamp}.`
                : `Refused at ${lastResult.timestamp} (HTTP ${lastResult.httpStatus}).`
            }
          />
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Recent Scans
          </h2>
          <ul className="mt-2 divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white text-sm">
            {history.map((item, idx) => (
              <li key={`${item.ticket_code}-${item.timestamp}-${idx}`} className="flex items-center justify-between px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-medium text-neutral-900">
                    {item.ticket_code}
                  </p>
                  <p className="text-xs text-neutral-500">{item.timestamp}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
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
