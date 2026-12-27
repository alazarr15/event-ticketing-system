import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, MapPin, QrCode, ShieldCheck, Ticket, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/apiClient";
import { useReveal } from "../../lib/useReveal";
import { EVTICK_SHOWCASE_EVENTS } from "../../data/mockEvents";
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
  };
}

export function LandingPage() {
  const { user } = useAuth();
  const [liveEvents, setLiveEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanned, setScanned] = useState(false);
  const rolesReveal = useReveal();

  useEffect(() => {
    let cancelled = false;
    apiRequest<EventItem[]>("/events/")
      .then((data) => {
        if (!cancelled) {
          setLiveEvents(data.filter((item) => item.status === "PUBLISHED").slice(0, 3));
        }
      })
      .catch(() => {
        if (!cancelled) setLiveEvents([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const primaryCta =
    user?.role === "ORGANIZER"
      ? { label: "Open Dashboard", to: "/organizer" }
      : user?.role === "DOOR_STAFF"
        ? { label: "Open Check-In", to: "/checkin" }
        : { label: "Explore Events", to: "/events" };

  return (
    <div className="space-y-14 pb-6">
      {/* Compact high-contrast hero */}
      <section className="grid items-center gap-10 border-b border-zinc-200/80 pb-12 pt-2 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF4D2A]/25 bg-[#FF4D2A]/10 px-3 py-1 text-xs font-semibold text-[#E63E1C]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D2A]" />
            Live ticketing · Zero overselling
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#0F1115] sm:text-5xl sm:leading-[1.08]">
            Live events, instant passes, single-use entry.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600">
            evtick connects attendees, organizers, and gate teams with row-locked ticket
            inventory, scannable QR passes, and audited check-in.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={primaryCta.to}
              className="group inline-flex items-center gap-2 rounded-full bg-[#FF4D2A] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98]"
            >
              {primaryCta.label}
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </Link>
            <Link
              to={user ? "/events" : "/login"}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F1115] transition-all duration-150 hover:border-zinc-400 hover:bg-zinc-50 active:scale-[0.98]"
            >
              {user ? "Browse Catalog" : "Quick Demo Access"}
            </Link>
          </div>
        </div>

        {/* Tactile notched digital ticket preview */}
        <div className="lg:col-span-5">
          <div className="relative mx-auto max-w-sm overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-lg shadow-zinc-900/5 transition-all duration-200 hover:-translate-y-1">
            <div className="flex">
              {/* Left coral/emerald accent strip */}
              <div
                className={`w-1.5 shrink-0 transition-colors duration-300 ${
                  scanned ? "bg-[#10B981]" : "bg-[#FF4D2A]"
                }`}
              />
              <div className="flex flex-1 flex-col sm:flex-row">
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide transition-colors ${
                        scanned
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-[#FF4D2A]/25 bg-[#FF4D2A]/10 text-[#E63E1C]"
                      }`}
                    >
                      {scanned ? "ADMITTED" : "ACTIVE"}
                    </span>
                    <h2 className="mt-3 text-base font-bold tracking-tight text-[#0F1115]">
                      Addis Tech Summit
                    </h2>
                    <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                      <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Skylight Hotel
                    </p>
                  </div>
                  <div className="mt-5">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                      Ticket code
                    </p>
                    <p className="font-mono text-xs font-semibold text-[#0F1115]">TKT-EVTICK88X</p>
                  </div>
                </div>

                {/* Perforated divider with semicircular notches */}
                <div className="relative hidden w-px border-l border-dashed border-zinc-300 sm:block">
                  <span className="absolute -top-2.5 -left-2.5 h-5 w-5 rounded-full border border-zinc-200/80 bg-[#F8F8F7]" />
                  <span className="absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full border border-zinc-200/80 bg-[#F8F8F7]" />
                </div>

                <div className="flex flex-col items-center justify-center bg-zinc-50/80 p-5 sm:w-36">
                  <div
                    className={`rounded-xl border border-zinc-200 bg-white p-2 transition-all ${
                      scanned ? "animate-admit-pulse border-emerald-300" : ""
                    }`}
                  >
                    <QRCodeSVG
                      value="TKT-EVTICK88X"
                      size={74}
                      level="M"
                      fgColor={scanned ? "#10B981" : "#0F1115"}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setScanned((s) => !s)}
                    className={`mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 active:scale-[0.98] ${
                      scanned
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-[#0F1115] text-white hover:bg-[#FF4D2A]"
                    }`}
                  >
                    {scanned ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                        Reset
                      </>
                    ) : (
                      <>
                        <QrCode className="h-3 w-3" strokeWidth={1.75} />
                        Test scan
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured live events */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F1115]">Upcoming drops</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Published events with live remaining seat counts.
            </p>
          </div>
          <Link
            to="/events"
            className="group inline-flex items-center gap-1 text-sm font-semibold text-[#0F1115] transition-colors hover:text-[#FF4D2A]"
          >
            View all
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
                  <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-200/70" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
                  <div className="h-2 w-full animate-pulse rounded-full bg-zinc-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {liveEvents.map((event, idx) => {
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
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className="animate-fade-slide-up group flex flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-900/5"
                >
                  <div
                    className={`relative flex h-28 items-start justify-between p-4 ${
                      BANNER_GRADIENTS[idx % BANNER_GRADIENTS.length]
                    }`}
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
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        Live
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold tracking-tight text-[#0F1115] transition-colors group-hover:text-[#FF4D2A]">
                          {event.title}
                        </h3>
                        <span className="shrink-0 text-sm font-bold tabular-nums text-[#0F1115]">
                          ${Number(event.price).toFixed(2)}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                        <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {event.venue}
                      </p>
                    </div>

                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span
                          className={
                            soldOut
                              ? "font-medium text-[#EF4444]"
                              : sellingFast
                                ? "font-medium text-[#F59E0B]"
                                : "text-zinc-500"
                          }
                        >
                          {soldOut
                            ? "Sold Out"
                            : `${event.tickets_remaining} of ${event.capacity} left`}
                        </span>
                        <span className="text-zinc-400">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            soldOut
                              ? "bg-[#EF4444]"
                              : sellingFast
                                ? "bg-[#F59E0B]"
                                : "bg-[#10B981]"
                          }`}
                          style={{ width: `${Math.max(event.tickets_sold > 0 ? 3 : 0, pct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}

            {EVTICK_SHOWCASE_EVENTS.slice(0, Math.max(0, 3 - liveEvents.length)).map(
              (item, idx) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-900/5"
                >
                  <div
                    className={`flex h-28 items-start justify-between p-4 ${
                      BANNER_GRADIENTS[(liveEvents.length + idx) % BANNER_GRADIENTS.length]
                    }`}
                  >
                    <div className="flex flex-col items-center justify-center rounded-lg bg-white px-2.5 py-1.5 leading-none text-[#0F1115]">
                      <span className="text-[10px] font-semibold text-zinc-500">{item.month}</span>
                      <span className="mt-0.5 text-sm font-bold tabular-nums">{item.day}</span>
                    </div>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      Preview
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold tracking-tight text-[#0F1115]">
                        {item.title}
                      </h3>
                      <span className="text-sm font-bold tabular-nums text-zinc-600">
                        ${item.price}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                      <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {item.venue}
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </section>

      {/* 3 Role Workspaces */}
      <section
        ref={rolesReveal.ref}
        className={`reveal border-t border-zinc-200/80 pt-12 ${
          rolesReveal.visible ? "is-visible" : ""
        }`}
      >
        <h2 className="text-2xl font-bold tracking-tight text-[#0F1115]">
          Built for every role
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          One sign-in flow with backend-enforced permissions for attendees, organizers, and door
          staff.
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Ticket,
              accent: "bg-[#FF4D2A]/10 text-[#FF4D2A]",
              title: "Attendee",
              desc: "Browse live drops, simulate checkout outcomes, and store scannable QR passes.",
              to: "/events",
              link: "Explore events",
            },
            {
              icon: Users,
              accent: "bg-amber-50 text-[#F59E0B]",
              title: "Organizer",
              desc: "Draft privately, publish live, and monitor tickets sold and check-ins in real time.",
              to: "/login",
              link: "Organizer sign in",
            },
            {
              icon: ShieldCheck,
              accent: "bg-emerald-50 text-[#10B981]",
              title: "Door Staff",
              desc: "Validate single-use ticket codes at speed with instant admit/reject feedback.",
              to: "/login",
              link: "Door staff sign in",
            },
          ].map((role) => {
            const Icon = role.icon;
            return (
              <div
                key={role.title}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-900/5"
              >
                <div>
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${role.accent}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-4 text-base font-bold tracking-tight text-[#0F1115]">
                    {role.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{role.desc}</p>
                </div>
                <Link
                  to={role.to}
                  className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#0F1115] transition-colors hover:text-[#FF4D2A]"
                >
                  {role.link}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
