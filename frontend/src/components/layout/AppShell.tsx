import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, QrCode, Ticket, LayoutDashboard, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { EvtickLogo } from "../ui/EvtickLogo";

function roleBadgeStyle(role: string) {
  switch (role) {
    case "ORGANIZER":
      return "bg-[#FF4D29]/10 text-[#C83517] border-[#FF4D29]/25";
    case "DOOR_STAFF":
      return "bg-teal-50 text-teal-800 border-teal-200";
    default:
      return "bg-neutral-100 text-neutral-700 border-neutral-200";
  }
}

function formatRoleLabel(role: string) {
  if (role === "DOOR_STAFF") return "Door Staff";
  if (role === "ORGANIZER") return "Organizer";
  return "Attendee";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isFullBleed = location.pathname === "/";

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200 ${
      isActive
        ? "bg-[#111110] text-white shadow-xs"
        : "text-neutral-600 hover:bg-neutral-100 hover:text-[#111110]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#111110]">
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled || !isFullBleed
            ? "border-b border-[#E7E4DF]/90 bg-[#FAF9F7]/85 backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="group shrink-0" aria-label="evtick home">
            <EvtickLogo />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1.5 md:flex">
            <NavLink to="/events" className={navLinkClass}>
              Events
            </NavLink>
            {user?.role === "ATTENDEE" && (
              <NavLink to="/tickets" className={navLinkClass}>
                <Ticket className="h-3.5 w-3.5" />
                My Tickets
              </NavLink>
            )}
            {user?.role === "ORGANIZER" && (
              <NavLink to="/organizer" className={navLinkClass}>
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </NavLink>
            )}
            {user?.role === "DOOR_STAFF" && (
              <NavLink to="/checkin" className={navLinkClass}>
                <QrCode className="h-3.5 w-3.5" />
                Door Check-In
              </NavLink>
            )}
          </nav>

          {/* Desktop right actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2 rounded-full border border-[#E7E4DF] bg-white py-1 pl-3 pr-1.5">
                  <span className="max-w-[160px] truncate text-xs font-medium text-neutral-700">
                    {user.email}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${roleBadgeStyle(
                      user.role
                    )}`}
                  >
                    {formatRoleLabel(user.role)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E4DF] bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-400 hover:text-[#111110]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-sm font-medium text-neutral-700 transition hover:text-[#111110]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-[#111110] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF4D29] hover:shadow-md"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E4DF] bg-white text-[#111110] md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>

        {/* Mobile dropdown menu */}
        {mobileOpen && (
          <div className="animate-modal-pop border-t border-[#E7E4DF] bg-white px-4 py-4 shadow-lg md:hidden">
            <nav className="flex flex-col gap-1.5">
              <NavLink
                to="/events"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
              >
                Events
              </NavLink>
              {user?.role === "ATTENDEE" && (
                <NavLink
                  to="/tickets"
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  My Tickets
                </NavLink>
              )}
              {user?.role === "ORGANIZER" && (
                <NavLink
                  to="/organizer"
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Organizer Dashboard
                </NavLink>
              )}
              {user?.role === "DOOR_STAFF" && (
                <NavLink
                  to="/checkin"
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
                >
                  Door Check-In
                </NavLink>
              )}
            </nav>

            <div className="mt-4 border-t border-[#E7E4DF] pt-4">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-neutral-800">{user.email}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#FF4D29]">
                      {formatRoleLabel(user.role)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-full border border-[#E7E4DF] px-3.5 py-1.5 text-xs font-semibold text-neutral-800"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="rounded-full border border-[#E7E4DF] px-4 py-2 text-center text-sm font-medium text-neutral-800"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-full bg-[#111110] px-4 py-2 text-center text-sm font-semibold text-white"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main
        key={location.pathname}
        className={`animate-page-enter flex-1 w-full ${
          isFullBleed ? "" : "mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
        }`}
      >
        {children}
      </main>

      <footer className="border-t border-[#E7E4DF] bg-[#0E0E0D] text-neutral-300">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center">
          <div>
            <EvtickLogo dark />
            <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-neutral-400">
              Modern event ticketing engineered with atomic inventory locking, single-use QR
              admission, and role-based control.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-sm">
            <Link to="/events" className="text-neutral-400 transition hover:text-white">
              Events
            </Link>
            <Link to="/login" className="text-neutral-400 transition hover:text-white">
              Sign in
            </Link>
            <Link to="/register" className="text-neutral-400 transition hover:text-white">
              Create account
            </Link>
            <a
              href="http://localhost:8000/api/docs/"
              target="_blank"
              rel="noreferrer"
              className="text-neutral-400 transition hover:text-white"
            >
              API Docs
            </a>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-neutral-500 sm:flex-row sm:px-6">
            <span>© {new Date().getFullYear()} evtick. Built for live moments.</span>
            <span className="font-mono text-[11px] text-neutral-500">
              PostgreSQL · Django DRF · React + TypeScript
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
