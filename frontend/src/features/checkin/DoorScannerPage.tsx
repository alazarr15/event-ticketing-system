import React, { useRef, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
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
    <section className="mx-auto max-w-xl py-2 sm:py-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">Door Check-In</h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Paste or scan a ticket code and press Enter to validate single-use entry.
        </p>
      </div>

      {/* High-contrast distraction-free input */}
      <form
        onSubmit={handleScan}
        className="mt-6 space-y-3 rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs sm:p-6"
      >
        <label htmlFor="ticket-code" className="block text-sm font-medium text-[#111111]">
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
          className="w-full rounded-md border border-[#E7E5E4] bg-[#FAF9F6] px-4 py-3 font-mono text-lg uppercase tracking-wider text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#111111]"
        />
        <button
          type="submit"
          disabled={submitting || !code.trim()}
          className="w-full rounded-md bg-[#111111] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#292524] disabled:opacity-45"
        >
          {submitting ? "Validating..." : "Validate & Admit"}
        </button>
      </form>

      {networkError && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Scan error" message={networkError} />
        </div>
      )}

      {/* Full-width high-contrast result banner */}
      {lastResult && (
        <div
          key={`${lastResult.ticket_code}-${lastResult.timestamp}`}
          className={`mt-5 flex w-full items-center gap-4 rounded-lg border p-5 ${
            lastResult.allowed
              ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
              : "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
          }`}
          role="status"
        >
          {lastResult.allowed ? (
            <CheckCircle2 className="h-8 w-8 shrink-0 text-[#059669]" strokeWidth={1.75} />
          ) : (
            <ShieldAlert className="h-8 w-8 shrink-0 text-[#DC2626]" strokeWidth={1.75} />
          )}
          <div className="min-w-0">
            <p className="text-lg font-semibold tracking-tight">
              {lastResult.allowed ? "ADMITTED" : `REJECTED — ${lastResult.reason}`}
            </p>
            <p className="mt-0.5 truncate font-mono text-xs opacity-90">
              {lastResult.ticket_code} · HTTP {lastResult.httpStatus} · {lastResult.timestamp}
            </p>
          </div>
        </div>
      )}

      {/* Recent scans */}
      {history.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold tracking-tight text-[#111111]">
            Recent Scans ({history.length})
          </h2>
          <div className="mt-2.5 overflow-hidden rounded-lg border border-[#E7E5E4] bg-white shadow-xs">
            <ul className="divide-y divide-[#E7E5E4]">
              {history.map((item, idx) => (
                <li
                  key={`${item.ticket_code}-${item.timestamp}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-medium text-[#111111]">
                      {item.ticket_code}
                    </p>
                    <p className="text-[11px] tabular-nums text-[#A8A29E]">{item.timestamp}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-medium tracking-wide ${
                      item.allowed
                        ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                        : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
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
