import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Database,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { EvtickLogo } from "../../components/ui/EvtickLogo";
import { apiRequest } from "../../lib/apiClient";
import type { EventItem } from "../../types/api";

const BANNER_GRADIENTS = [
  "bg-gradient-to-br from-[#FF4D2A] via-[#E63E1C] to-[#7C2D12]",
  "bg-gradient-to-br from-[#0F1115] via-[#1F242D] to-[#334155]",
  "bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#78350F]",
  "bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#0F1115]",
];

function formatDateParts(iso: string) {
  const date = new Date(iso);
  return {
    month: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    day: date.toLocaleString("en-US", { day: "2-digit" }),
    time: date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  };
}

function getBannerGradient(id: string, index: number) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return BANNER_GRADIENTS[(hash + index) % BANNER_GRADIENTS.length];
}

export function LandingPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    apiRequest<EventItem[]>("/events/")
      .then((data) => {
        if (!cancelled) {
          setEvents(data.filter((item) => item.status === "PUBLISHED").slice(0, 3));
        }
      })
      .catch(() => {
        if (!cancelled) setEvents([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-16">
      {/* 1. Split Hero */}
      <section className="grid items-center gap-10 border-b border-zinc-200/80 pb-14 pt-2 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-3xl font-bold tracking-tight text-[#0F1115] sm:text-5xl sm:leading-[1.08]">
            Live event ticketing, built to never oversell.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600">
            Atomic inventory locking, QR digital passes, and instant single-use check-in on one
            platform.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/events"
              className="group inline-flex items-center gap-2 rounded-full bg-[#FF4D2A] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98]"
            >
              Browse Events
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F1115] transition-all duration-150 hover:border-zinc-400 hover:bg-zinc-50 active:scale-[0.98]"
            >
              Try Demo Accounts
            </Link>
          </div>
        </div>

        {/* Interactive Mock Digital Ticket Stub */}
        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-sm overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-900/5">
            <div className="flex">
              <div className="w-1.5 shrink-0 bg-[#10B981]" />
              <div className="flex flex-1 flex-col sm:flex-row">
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                      ADMITTED
                    </span>
                    <h2 className="mt-3 text-base font-bold tracking-tight text-[#0F1115]">
                      Addis Tech Summit 2026
                    </h2>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500">
                      <Calendar className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
                      Jan 10, 2027 · 6:00 PM
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                      <MapPin className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
                      Skylight Hotel
                    </p>
                  </div>
                  <div className="mt-5 border-t border-zinc-100 pt-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                      Ticket Code
                    </p>
                    <p className="font-mono text-xs font-semibold tracking-wider text-[#0F1115]">
                      TKT-DEMO-2026
                    </p>
                  </div>
                </div>

                {/* Perforated dashed divider with notches */}
                <div className="relative hidden w-px border-l border-dashed border-zinc-300 sm:block">
                  <span className="absolute -top-2.5 -left-2.5 h-5 w-5 rounded-full border border-zinc-200/80 bg-[#F8F8F7]" />
                  <span className="absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full border border-zinc-200/80 bg-[#F8F8F7]" />
                </div>
                <div className="border-t border-dashed border-zinc-300 sm:hidden" />

                <div className="flex flex-col items-center justify-center bg-zinc-50/80 p-5 sm:w-36">
                  <div className="rounded-xl border border-zinc-200 bg-white p-2.5">
                    <QRCodeSVG value="TKT-DEMO-2026" size={78} level="M" fgColor="#0F1115" />
                  </div>
                  <p className="mt-2 font-mono text-[10px] font-medium text-zinc-500">
                    GATE A
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Featured Events */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F1115]">
              Live Featured Events
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Published drops loaded straight from the API.
            </p>
          </div>
          <Link
            to="/events"
            className="group inline-flex items-center gap-1 text-sm font-semibold text-[#0F1115] transition-colors hover:text-[#FF4D2A]"
          >
            View all events
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              strokeWidth={1.75}
            />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white"
              >
                <div className="h-28 animate-pulse bg-zinc-200/70" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200/70" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
                  <div className="h-1.5 w-full animate-pulse rounded-full bg-zinc-100" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
            No published events yet. Sign in as Organizer to publish the first drop.
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event, idx) => {
              const d = formatDateParts(event.starts_at);
              const soldOut = event.tickets_remaining <= 0;
              const sellingFast =
                !soldOut && event.tickets_remaining / Math.max(1, event.capacity) <= 0.2;
              const pct = Math.min(
                100,
                Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
              );

              return (
                <Link
                  key={event.id}
                  to="/events"
                  style={{ animationDelay: `${idx * 50}ms` }}
                  className="animate-fade-slide-up group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-900/5"
                >
                  <div>
                    <div
                      className={`relative flex h-28 items-start justify-between p-4 ${getBannerGradient(
                        event.id,
                        idx
                      )}`}
                    >
                      <div className="flex flex-col items-center justify-center rounded-lg bg-white px-2.5 py-1.5 leading-none text-[#0F1115] shadow-sm">
                        <span className="text-[10px] font-semibold text-zinc-500">{d.month}</span>
                        <span className="mt-0.5 text-sm font-bold tabular-nums">{d.day}</span>
                      </div>

                      {soldOut ? (
                        <span className="rounded-full bg-[#EF4444] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Sold Out
                        </span>
                      ) : sellingFast ? (
                        <span className="rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Selling Fast
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          </span>
                          Live
                        </span>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold tracking-tight text-[#0F1115] transition-colors group-hover:text-[#FF4D2A]">
                          {event.title}
                        </h3>
                        <span className="shrink-0 text-sm font-bold tabular-nums text-[#0F1115]">
                          ${Number(event.price).toFixed(2)}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        {event.venue}
                      </p>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span
                            className={
                              soldOut
                                ? "font-semibold text-[#EF4444]"
                                : sellingFast
                                  ? "font-semibold text-[#F59E0B]"
                                  : "text-zinc-500"
                            }
                          >
                            {soldOut
                              ? "Sold Out"
                              : `${event.tickets_remaining} of ${event.capacity} left`}
                          </span>
                          <span className="text-zinc-400">{pct}% claimed</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ease-out ${
                              soldOut
                                ? "bg-[#EF4444]"
                                : sellingFast
                                  ? "bg-[#F59E0B]"
                                  : "bg-[#10B981]"
                            }`}
                            style={{ width: `${Math.max(event.tickets_sold > 0 ? 4 : 0, pct)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Three-Role Workflow Strip */}
      <section>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: "01. Organizers",
              desc: "Create, publish & track live check-ins",
            },
            {
              step: "02. Attendees",
              desc: "Instant checkout & QR digital passes",
            },
            {
              step: "03. Door Staff",
              desc: "Sub-second single-use gate validation",
            },
          ].map((role, idx) => (
            <div
              key={role.step}
              style={{ animationDelay: `${idx * 50}ms` }}
              className="animate-fade-slide-up rounded-2xl border border-zinc-200/80 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-900/5"
            >
              <p className="font-mono text-xs font-semibold text-[#FF4D2A]">{role.step}</p>
              <p className="mt-2 text-base font-semibold tracking-tight text-[#0F1115]">
                {role.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Engineering Trust Strip */}
      <section className="rounded-2xl bg-[#0F1115] px-6 py-7 text-white sm:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#FF4D2A]" strokeWidth={1.75} />
            <div>
              <p className="text-sm font-bold tracking-tight">0% Oversell</p>
              <p className="mt-0.5 text-xs text-zinc-400">PostgreSQL row-level locking</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" strokeWidth={1.75} />
            <div>
              <p className="text-sm font-bold tracking-tight">Single-Use QR</p>
              <p className="mt-0.5 text-xs text-zinc-400">Atomic check-in &amp; audit log</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" strokeWidth={1.75} />
            <div>
              <p className="text-sm font-bold tracking-tight">Role-Scoped API</p>
              <p className="mt-0.5 text-xs text-zinc-400">JWT + DRF permissions</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Minimal Footer */}
      <footer className="flex flex-col items-start justify-between gap-4 border-t border-zinc-200/80 pt-6 text-sm text-zinc-500 sm:flex-row sm:items-center">
        <EvtickLogo />
        <nav className="flex flex-wrap items-center gap-6">
          <Link to="/events" className="transition-colors hover:text-[#0F1115]">
            Events
          </Link>
          <Link to="/login" className="transition-colors hover:text-[#0F1115]">
            Sign In
          </Link>
          <Link to="/register" className="transition-colors hover:text-[#0F1115]">
            Register
          </Link>
          <a
            href="http://localhost:8000/api/docs/"
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-[#0F1115]"
          >
            API Docs
          </a>
        </nav>
      </footer>
    </div>
  );
}
