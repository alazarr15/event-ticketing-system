import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, MapPin, QrCode, ShieldCheck, Ticket, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/apiClient";
import { useReveal } from "../../lib/useReveal";
import { EVTICK_SHOWCASE_EVENTS } from "../../data/mockEvents";
import type { EventItem } from "../../types/api";

function formatDateParts(iso: string) {
  const date = new Date(iso);
  return {
    month: date.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    day: date.toLocaleString("en-US", { day: "2-digit" }),
    full: date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
  };
}

export function LandingPage() {
  const { user } = useAuth();
  const [liveEvents, setLiveEvents] = useState<EventItem[]>([]);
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
        : { label: "Browse Events", to: "/events" };

  return (
    <div className="space-y-14 pb-6">
      {/* Compact editorial hero */}
      <section className="grid items-center gap-8 border-b border-[#E7E5E4] pb-12 pt-2 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-3xl font-semibold tracking-tight text-[#111111] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            Event ticketing with guaranteed inventory and single-use entry.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#57534E]">
            evtick gives attendees QR passes, organizers live sales metrics, and door teams
            instant check-in validation — backed by PostgreSQL row locking.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={primaryCta.to}
              className="inline-flex items-center gap-2 rounded-md bg-[#111111] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#292524]"
            >
              {primaryCta.label}
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
            <Link
              to={user ? "/events" : "/login"}
              className="inline-flex items-center gap-2 rounded-md border border-[#E7E5E4] bg-white px-4 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:bg-stone-50"
            >
              {user ? "View Catalog" : "Demo Accounts"}
            </Link>
          </div>
        </div>

        {/* Clean interactive digital ticket preview */}
        <div className="lg:col-span-5">
          <div className="mx-auto max-w-sm overflow-hidden rounded-lg border border-[#E7E5E4] bg-white shadow-xs">
            <div className="flex flex-col sm:flex-row">
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      scanned
                        ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                        : "border-[#E7E5E4] bg-stone-100 text-[#57534E]"
                    }`}
                  >
                    {scanned ? "ADMITTED" : "ACTIVE"}
                  </span>
                  <h2 className="mt-3 text-base font-semibold tracking-tight text-[#111111]">
                    Addis Tech Summit
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-[#57534E]">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Skylight Hotel
                  </p>
                </div>
                <div className="mt-5">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[#A8A29E]">
                    Pass code
                  </p>
                  <p className="font-mono text-xs font-medium text-[#111111]">TKT-EVTICK88X</p>
                </div>
              </div>

              <div className="hidden w-px border-l border-dashed border-[#E7E5E4] sm:block" />
              <div className="border-t border-dashed border-[#E7E5E4] sm:hidden" />

              <div className="flex flex-col items-center justify-center bg-[#FAF9F6] p-5 sm:w-36">
                <div className="rounded-md border border-[#E7E5E4] bg-white p-2">
                  <QRCodeSVG
                    value="TKT-EVTICK88X"
                    size={76}
                    level="M"
                    fgColor={scanned ? "#059669" : "#111111"}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setScanned((s) => !s)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#57534E] underline underline-offset-2 transition-colors hover:text-[#111111]"
                >
                  {scanned ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" strokeWidth={1.75} />
                      Reset
                    </>
                  ) : (
                    <>
                      <QrCode className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Test scan
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming events row */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">
              Upcoming events
            </h2>
            <p className="mt-1 text-sm text-[#57534E]">
              Live published drops with real-time seat availability.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#111111] hover:underline"
          >
            View all
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {liveEvents.map((event) => {
            const d = formatDateParts(event.starts_at);
            const soldOut = event.tickets_remaining <= 0;
            const lowStock =
              !soldOut && event.tickets_remaining / Math.max(1, event.capacity) <= 0.25;
            const pct = Math.min(
              100,
              Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100)
            );
            return (
              <Link
                key={event.id}
                to="/events"
                className="flex flex-col justify-between rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs transition-colors hover:border-stone-400"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-md border border-[#E7E5E4] bg-[#FAF9F6] leading-none">
                      <span className="text-[10px] font-medium text-[#57534E]">{d.month}</span>
                      <span className="mt-0.5 text-sm font-semibold tabular-nums text-[#111111]">
                        {d.day}
                      </span>
                    </div>
                    <span className="font-medium tabular-nums text-sm text-[#111111]">
                      ${Number(event.price).toFixed(2)}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-semibold tracking-tight text-[#111111]">
                    {event.title}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#57534E]">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {event.venue}
                  </p>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span
                      className={
                        soldOut
                          ? "font-medium text-[#DC2626]"
                          : lowStock
                            ? "font-medium text-[#D97706]"
                            : "text-[#57534E]"
                      }
                    >
                      {soldOut
                        ? "Sold out"
                        : `${event.tickets_remaining} of ${event.capacity} remaining`}
                    </span>
                    <span className="text-[#A8A29E]">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={`h-full rounded-full ${
                        soldOut ? "bg-[#DC2626]" : lowStock ? "bg-[#D97706]" : "bg-[#059669]"
                      }`}
                      style={{ width: `${Math.max(event.tickets_sold > 0 ? 3 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}

          {EVTICK_SHOWCASE_EVENTS.slice(0, Math.max(0, 3 - liveEvents.length)).map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-md border border-[#E7E5E4] bg-[#FAF9F6] leading-none">
                    <span className="text-[10px] font-medium text-[#57534E]">{item.month}</span>
                    <span className="mt-0.5 text-sm font-semibold tabular-nums text-[#111111]">
                      {item.day}
                    </span>
                  </div>
                  <span className="text-sm font-medium tabular-nums text-[#57534E]">
                    ${item.price}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-[#111111]">
                  {item.title}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-[#57534E]">
                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {item.venue}
                </p>
              </div>
              <p className="mt-5 text-xs text-[#A8A29E]">{item.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Role workspaces summary */}
      <section
        ref={rolesReveal.ref}
        className={`reveal border-t border-[#E7E5E4] pt-12 ${
          rolesReveal.visible ? "is-visible" : ""
        }`}
      >
        <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">
          Three role-based workspaces
        </h2>
        <p className="mt-1 text-sm text-[#57534E]">
          One authentication flow with backend-enforced permissions for each role.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Ticket,
              title: "Attendee",
              desc: "Browse published events, test checkout outcomes, and access QRCodeSVG passes.",
              to: "/events",
              link: "Explore events",
            },
            {
              icon: Users,
              title: "Organizer",
              desc: "Create drafts, publish live, and track sold and checked-in metrics per event.",
              to: "/login",
              link: "Sign in as organizer",
            },
            {
              icon: ShieldCheck,
              title: "Door Staff",
              desc: "Validate single-use ticket codes with instant admit or reject audit logging.",
              to: "/login",
              link: "Sign in as door staff",
            },
          ].map((role) => {
            const Icon = role.icon;
            return (
              <div
                key={role.title}
                className="flex flex-col justify-between rounded-lg border border-[#E7E5E4] bg-white p-5 shadow-xs"
              >
                <div>
                  <Icon className="h-5 w-5 text-[#111111]" strokeWidth={1.75} />
                  <h3 className="mt-3 text-base font-semibold tracking-tight text-[#111111]">
                    {role.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">{role.desc}</p>
                </div>
                <Link
                  to={role.to}
                  className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[#111111] hover:underline"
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
