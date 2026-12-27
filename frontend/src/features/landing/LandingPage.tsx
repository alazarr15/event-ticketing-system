import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Zap,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/apiClient";
import { useReveal } from "../../lib/useReveal";
import { EVTICK_MARQUEE_ITEMS, EVTICK_SHOWCASE_EVENTS } from "../../data/mockEvents";
import type { EventItem } from "../../types/api";

type RoleTab = "ATTENDEE" | "ORGANIZER" | "DOOR_STAFF";

const ROLE_TABS: Record<
  RoleTab,
  {
    label: string;
    headline: string;
    summary: string;
    bullets: string[];
    ctaLabel: string;
    ctaTo: string;
    badge: string;
    accent: string;
    mockTitle: string;
    mockRows: { k: string; v: string }[];
  }
> = {
  ATTENDEE: {
    label: "Attendees",
    headline: "Book in seconds. Walk right in.",
    summary:
      "Browse live drops, see real-time remaining seats, test checkout, and carry crisp QR passes right on your phone.",
    bullets: [
      "Real-time seat availability — zero double-booking",
      "Instant QRCodeSVG tickets in your wallet",
      "Live status badges from Active to Checked In",
    ],
    ctaLabel: "Explore live events",
    ctaTo: "/events",
    badge: "attendee@demo.com",
    accent: "from-[#FF4D29] to-[#F97316]",
    mockTitle: "evtick Wallet",
    mockRows: [
      { k: "Pass", v: "TKT-EVTICK942A" },
      { k: "Status", v: "ACTIVE" },
      { k: "Seats", v: "2 × General" },
    ],
  },
  ORGANIZER: {
    label: "Organizers",
    headline: "Launch drops with live command.",
    summary:
      "Draft privately, publish when ready, and watch ticket velocity and gate check-ins update in one focused dashboard.",
    bullets: [
      "Private DRAFT mode invisible to the public",
      "Live sell-through & checked-in counts",
      "Strict ownership isolation across organizers",
    ],
    ctaLabel: "Sign in as organizer",
    ctaTo: "/login",
    badge: "organizer@demo.com",
    accent: "from-[#111110] to-[#3F3F46]",
    mockTitle: "Live Drop Metrics",
    mockRows: [
      { k: "Capacity", v: "100 seats" },
      { k: "Sold", v: "74 tickets" },
      { k: "Checked in", v: "58 admitted" },
    ],
  },
  DOOR_STAFF: {
    label: "Door Staff",
    headline: "One scan. One honest answer.",
    summary:
      "Purpose-built mobile-first gate console that admits valid passes once and flags replays or fakes immediately.",
    bullets: [
      "Atomic single-use lock prevents screenshot reuse",
      "Instant green ADMITTED or red REJECTED feedback",
      "Every scan logged in an immutable audit trail",
    ],
    ctaLabel: "Open door console",
    ctaTo: "/login",
    badge: "door@demo.com",
    accent: "from-teal-700 to-emerald-600",
    mockTitle: "Gate Alpha Scanner",
    mockRows: [
      { k: "Last scan", v: "ADMITTED · 200" },
      { k: "Replay", v: "BLOCKED · 409" },
      { k: "Audit log", v: "Recorded" },
    ],
  },
};

function InteractiveHeroTicket() {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [scanned, setScanned] = useState(false);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 12, y: px * 14 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  return (
    <div
      className="relative mx-auto w-full max-w-[360px] [perspective:1100px]"
      onMouseMove={handleMove}
      onMouseLeave={resetTilt}
    >
      {/* Ambient glow behind card */}
      <div
        aria-hidden="true"
        className={`animate-orb pointer-events-none absolute -inset-6 rounded-full blur-3xl transition-colors duration-700 ${
          scanned ? "bg-emerald-400/25" : "bg-[#FF4D29]/25"
        }`}
      />

      <div
        className="animate-ticket-float relative transition-transform duration-200 ease-out"
        style={{
          transform:
            tilt.x !== 0 || tilt.y !== 0
              ? `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`
              : undefined,
        }}
      >
        <div className="relative overflow-hidden rounded-3xl border border-[#111110]/10 bg-[#111110] text-white shadow-[0_30px_80px_-20px_rgba(17,17,16,0.45)]">
          {/* Holographic shimmer sweep */}
          <div
            aria-hidden="true"
            className="animate-shimmer pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent"
          />

          {/* Top ticket art */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#FF4D29] via-[#E53E1E] to-[#1A1614] p-6 pb-7">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/95 backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                evtick pass
              </span>
              <span className="font-mono text-xs text-white/80">ADDIS · 2026</span>
            </div>

            <h3 className="mt-5 text-2xl font-bold leading-tight tracking-tight">
              Addis Tech Summit
              <span className="block font-serif text-3xl font-normal italic text-white/90">
                Opening Night
              </span>
            </h3>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Oct 24 · 6:00 PM
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                Skylight Hall
              </span>
            </div>
          </div>

          {/* Perforated tear divider */}
          <div className="relative flex items-center justify-between bg-[#111110]">
            <span className="h-5 w-5 -translate-x-2.5 rounded-full bg-[#FAF9F7]" />
            <div className="mx-2 flex-1 border-t border-dashed border-white/20" />
            <span className="h-5 w-5 translate-x-2.5 rounded-full bg-[#FAF9F7]" />
          </div>

          {/* Bottom stub with QR & interactive scan demo */}
          <div className="flex items-center justify-between gap-4 px-6 pb-6 pt-3">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                Ticket code
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold tracking-wider text-white">
                TKT-EVTICK88X
              </p>

              <button
                type="button"
                onClick={() => setScanned((s) => !s)}
                className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 ${
                  scanned
                    ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
                    : "bg-white text-[#111110] hover:bg-[#FF4D29] hover:text-white"
                }`}
              >
                {scanned ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    ADMITTED · Reset
                  </>
                ) : (
                  <>
                    <QrCode className="h-3.5 w-3.5" />
                    Tap to test scan
                  </>
                )}
              </button>
            </div>

            <div className="relative shrink-0 overflow-hidden rounded-2xl bg-white p-2.5 shadow-inner">
              <QRCodeSVG
                value="TKT-EVTICK88X"
                size={84}
                level="M"
                fgColor={scanned ? "#059669" : "#111110"}
              />
              {!scanned && (
                <div
                  aria-hidden="true"
                  className="animate-scan-beam pointer-events-none absolute inset-x-1.5 h-0.5 rounded-full bg-[#FF4D29] shadow-[0_0_8px_#FF4D29]"
                />
              )}
              {scanned && (
                <div className="animate-status-flash absolute inset-0 flex items-center justify-center bg-emerald-600/90 text-white">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Subtle interactive caption */}
        <p className="mt-4 text-center text-[11px] font-medium tracking-wide text-neutral-500">
          Move to tilt · Click pass button to simulate gate scan
        </p>
      </div>
    </div>
  );
}

export function LandingPage() {
  const { user } = useAuth();
  const [liveEvents, setLiveEvents] = useState<EventItem[]>([]);
  const [activeRole, setActiveRole] = useState<RoleTab>("ATTENDEE");

  const featuredReveal = useReveal();
  const rolesReveal = useReveal();
  const stepsReveal = useReveal();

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

  const currentRole = ROLE_TABS[activeRole];
  const heroPrimaryCta =
    user?.role === "ORGANIZER"
      ? { label: "Open Dashboard", to: "/organizer" }
      : user?.role === "DOOR_STAFF"
        ? { label: "Open Door Scanner", to: "/checkin" }
        : { label: "Explore Events", to: "/events" };

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative bg-dot-grid pb-16 pt-8 sm:pb-24 sm:pt-14">
        {/* Soft corner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-1/4 h-72 w-72 rounded-full bg-[#FF4D29]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8">
          {/* Left editorial copy */}
          <div className="lg:col-span-7">
            <div className="hero-rise inline-flex items-center gap-2 rounded-full border border-[#E7E4DF] bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-[#FF4D29] animate-pulse" />
              <span>Now live on evtick</span>
              <span className="text-neutral-300">|</span>
              <span className="text-neutral-500">Zero overselling guaranteed</span>
            </div>

            <h1 className="hero-rise hero-delay-1 mt-6 text-4xl font-extrabold leading-[1.03] tracking-[-0.04em] text-[#111110] sm:text-6xl lg:text-[4.25rem]">
              Live moments,
              <br />
              <span className="font-serif font-normal italic text-[#FF4D29]">effortlessly</span>{" "}
              ticketed.
            </h1>

            <p className="hero-rise hero-delay-2 mt-6 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg">
              evtick brings organizers, attendees, and door teams onto one fast platform —
              with atomic seat locking, crisp QR passes, and instant single-use check-in.
            </p>

            <div className="hero-rise hero-delay-3 mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={heroPrimaryCta.to}
                className="group inline-flex items-center gap-2 rounded-full bg-[#111110] px-6 py-3.5 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF4D29] hover:shadow-lg"
              >
                {heroPrimaryCta.label}
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                to={user ? "/events" : "/register"}
                className="inline-flex items-center gap-2 rounded-full border border-[#D8D4CE] bg-white px-6 py-3.5 text-sm font-semibold text-[#111110] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#111110]"
              >
                {user ? "Browse Catalog" : "Start Hosting"}
              </Link>
            </div>

            {/* Quiet trust metrics */}
            <div className="hero-rise hero-delay-4 mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-[#E7E4DF] pt-6">
              <div>
                <p className="font-mono text-2xl font-semibold tracking-tight text-[#111110]">0%</p>
                <p className="mt-0.5 text-xs text-neutral-500">Oversell rate</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold tracking-tight text-[#111110]">1×</p>
                <p className="mt-0.5 text-xs text-neutral-500">Single-use QR</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold tracking-tight text-[#111110]">3</p>
                <p className="mt-0.5 text-xs text-neutral-500">Role workspaces</p>
              </div>
            </div>
          </div>

          {/* Right interactive 3D ticket */}
          <div className="hero-rise hero-delay-2 lg:col-span-5">
            <InteractiveHeroTicket />
          </div>
        </div>
      </section>

      {/* 2. INFINITE MARQUEE STRIP */}
      <section className="marquee-wrapper overflow-hidden border-y border-[#E7E4DF] bg-[#111110] py-4 text-white">
        <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap">
          {[...EVTICK_MARQUEE_ITEMS, ...EVTICK_MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-10 text-sm font-medium tracking-wide text-white/85"
            >
              <span>{item}</span>
              <Sparkles className="h-3.5 w-3.5 text-[#FF4D29]" />
            </span>
          ))}
        </div>
      </section>

      {/* 3. FEATURED EVENTS (Live API + evtick Curated Mock Previews) */}
      <section
        ref={featuredReveal.ref}
        className={`reveal mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 ${
          featuredReveal.visible ? "is-visible" : ""
        }`}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF4D29]">
              Curated on evtick
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111110] sm:text-4xl">
              Upcoming{" "}
              <span className="font-serif font-normal italic text-neutral-600">experiences</span>
            </h2>
          </div>
          <Link
            to="/events"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#111110] transition hover:text-[#FF4D29]"
          >
            View all live events
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {/* Live published events from Django API */}
          {liveEvents.map((event) => {
            const pct = Math.min(100, Math.round((event.tickets_sold / Math.max(1, event.capacity)) * 100));
            return (
              <Link
                key={event.id}
                to="/events"
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white transition-all duration-300 hover:-translate-y-1.5 hover:border-[#111110]/25 hover:shadow-[0_20px_50px_-20px_rgba(17,17,16,0.2)]"
              >
                <div className="relative flex h-40 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#111110] via-[#262321] to-[#FF4D29]/85 p-5 text-white">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live Drop
                    </span>
                    <span className="font-mono text-sm font-semibold">
                      ${Number(event.price).toFixed(2)}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-white/75">
                    {new Date(event.starts_at).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="text-lg font-bold tracking-tight text-[#111110] transition group-hover:text-[#FF4D29]">
                      {event.title}
                    </h3>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-neutral-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {event.venue}
                    </p>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-emerald-700">
                        {event.tickets_remaining > 0
                          ? `${event.tickets_remaining} seats left`
                          : "Sold out"}
                      </span>
                      <span className="font-mono text-neutral-400">{pct}% full</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-[#FF4D29] transition-all duration-700"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}

          {/* Fill up to 3 cards with evtick showcase mock previews */}
          {EVTICK_SHOWCASE_EVENTS.slice(0, Math.max(0, 3 - liveEvents.length)).map((item) => (
            <div
              key={item.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E7E4DF] bg-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_50px_-20px_rgba(17,17,16,0.16)]"
            >
              <div
                className={`relative flex h-40 flex-col justify-between overflow-hidden bg-gradient-to-br p-5 text-white ${item.gradient}`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-xs">
                    {item.category}
                  </span>
                  <span className="font-mono text-sm font-semibold">${item.price}</span>
                </div>
                <p className="font-mono text-xs text-white/80">{item.dateLabel}</p>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-[#111110]">{item.title}</h3>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-neutral-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {item.venue}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-3 text-xs">
                  <span className="font-medium text-neutral-500">{item.spotsLabel}</span>
                  <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-semibold text-neutral-600">
                    evtick preview
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. INTERACTIVE 3-ROLE WORKSPACE SWITCHER */}
      <section
        ref={rolesReveal.ref}
        className={`reveal border-y border-[#E7E4DF] bg-white py-20 sm:py-24 ${
          rolesReveal.visible ? "is-visible" : ""
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF4D29]">
                One login. Three workspaces.
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111110] sm:text-4xl">
                Built for every person{" "}
                <span className="font-serif font-normal italic text-neutral-600">in the room.</span>
              </h2>
            </div>

            {/* Pill switcher */}
            <div className="inline-flex rounded-full border border-[#E7E4DF] bg-[#FAF9F7] p-1">
              {(["ATTENDEE", "ORGANIZER", "DOOR_STAFF"] as RoleTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveRole(tab)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                    activeRole === tab
                      ? "bg-[#111110] text-white shadow-sm"
                      : "text-neutral-600 hover:text-[#111110]"
                  }`}
                >
                  {ROLE_TABS[tab].label}
                </button>
              ))}
            </div>
          </div>

          <div
            key={activeRole}
            className="animate-page-enter mt-10 grid items-center gap-8 rounded-3xl border border-[#E7E4DF] bg-[#FAF9F7] p-6 sm:p-10 lg:grid-cols-12"
          >
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E4DF] bg-white px-3 py-1 font-mono text-xs text-neutral-600">
                <Users className="h-3.5 w-3.5 text-[#FF4D29]" />
                {currentRole.badge}
              </span>
              <h3 className="mt-4 text-2xl font-bold tracking-tight text-[#111110] sm:text-3xl">
                {currentRole.headline}
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-600 sm:text-base">
                {currentRole.summary}
              </p>

              <ul className="mt-6 space-y-2.5">
                {currentRole.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm text-neutral-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D29]" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <Link
                to={currentRole.ctaTo}
                className="group mt-7 inline-flex items-center gap-2 rounded-full bg-[#111110] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF4D29]"
              >
                {currentRole.ctaLabel}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="lg:col-span-5">
              <div
                className={`overflow-hidden rounded-2xl bg-gradient-to-br p-6 text-white shadow-xl ${currentRole.accent}`}
              >
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <span className="text-sm font-semibold">{currentRole.mockTitle}</span>
                  <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
                </div>
                <dl className="mt-5 space-y-3.5">
                  {currentRole.mockRows.map((row) => (
                    <div
                      key={row.k}
                      className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3 backdrop-blur-xs"
                    >
                      <dt className="text-xs text-white/75">{row.k}</dt>
                      <dd className="font-mono text-sm font-semibold text-white">{row.v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS (3 Crisp Steps) */}
      <section
        ref={stepsReveal.ref}
        className={`reveal mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 ${
          stepsReveal.visible ? "is-visible" : ""
        }`}
      >
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF4D29]">
            Simplicity by design
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111110] sm:text-4xl">
            From click to curtain in three steps
          </h2>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            {
              num: "01",
              icon: Ticket,
              title: "Pick your moment",
              desc: "Discover live events with honest remaining seat counts straight from PostgreSQL.",
            },
            {
              num: "02",
              icon: Lock,
              title: "Lock your seat",
              desc: "Row-level locking guarantees your checkout never oversells — even during a rush.",
            },
            {
              num: "03",
              icon: ShieldCheck,
              title: "Scan once & walk in",
              desc: "Door staff validate your QR pass atomically and log every entry in real time.",
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="group rounded-2xl border border-[#E7E4DF] bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#111110]/20 hover:shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF9F7] text-[#FF4D29] ring-1 ring-[#E7E4DF] transition group-hover:bg-[#FF4D29] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-2xl font-bold text-neutral-200 transition group-hover:text-[#FF4D29]/40">
                    {step.num}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-bold tracking-tight text-[#111110]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. CLOSING DARK CTA BAND */}
      <section className="relative overflow-hidden bg-[#0E0E0D] bg-dot-grid-dark py-20 text-white sm:py-24">
        <div
          aria-hidden="true"
          className="animate-orb pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF4D29]/20 blur-3xl"
        />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-medium text-white/80">
            <Zap className="h-3.5 w-3.5 text-[#FF4D29]" />
            Try evtick live in under 10 seconds
          </span>
          <h2 className="mt-6 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            Ready for your next{" "}
            <span className="font-serif font-normal italic text-[#FF4D29]">sold-out</span> night?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-neutral-400 sm:text-base">
            Explore live events right now or jump straight in with our one-click demo logins for
            Attendee, Organizer, and Door Staff.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/events"
              className="group inline-flex items-center gap-2 rounded-full bg-[#FF4D29] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#FF4D29]/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ff5f3f]"
            >
              Browse Events
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Try Demo Accounts
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
