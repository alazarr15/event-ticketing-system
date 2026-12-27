import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, LogOut, Menu, QrCode, Ticket, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { EvtickLogo } from "../ui/EvtickLogo";

function formatRoleLabel(role: string) {
  if (role === "DOOR_STAFF") return "Door Staff";
  if (role === "ORGANIZER") return "Organizer";
  return "Attendee";
}

function roleBadgeClass(role: string) {
  if (role === "ORGANIZER") return "bg-amber-50 text-amber-800 border-amber-200";
  if (role === "DOOR_STAFF") return "bg-emerald-50 text-emerald-800 border-emerald-200";
  return "bg-zinc-100 text-zinc-700 border-zinc-200";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const renderNavLink = (
    to: string,
    label: string,
    icon?: React.ReactNode
  ) => {
    const isActive =
      to === "/events"
        ? location.pathname === "/events"
        : location.pathname.startsWith(to);

    return (
      <NavLink
        to={to}
        data-active={isActive}
        className={`nav-link-underline inline-flex h-14 items-center gap-1.5 px-3 text-sm font-medium transition-colors ${
          isActive ? "text-[#0F1115]" : "text-zinc-500 hover:text-[#0F1115]"
        }`}
      >
        {icon}
        {label}
      </NavLink>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F7] text-[#0F1115]">
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-7">
            <Link to="/" aria-label="evtick home" className="group shrink-0">
              <EvtickLogo />
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {renderNavLink("/events", "Events")}
              {user?.role === "ATTENDEE" &&
                renderNavLink(
                  "/tickets",
                  "My Tickets",
                  <Ticket className="h-4 w-4" strokeWidth={1.75} />
                )}
              {user?.role === "ORGANIZER" &&
                renderNavLink(
                  "/organizer",
                  "Dashboard",
                  <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
                )}
              {user?.role === "DOOR_STAFF" &&
                renderNavLink(
                  "/checkin",
                  "Check-In",
                  <QrCode className="h-4 w-4" strokeWidth={1.75} />
                )}
            </nav>
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2 rounded-full border border-zinc-200/90 bg-zinc-50 py-1 pl-3 pr-1.5 text-xs">
                  <span className="max-w-[170px] truncate font-medium text-zinc-700">
                    {user.email}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${roleBadgeClass(
                      user.role
                    )}`}
                  >
                    {formatRoleLabel(user.role)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F1115] transition-all duration-150 hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98]"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-3.5 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-[#0F1115]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-[#FF4D2A] px-4 py-1.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-[#0F1115] transition-all duration-150 active:scale-[0.98] md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {mobileOpen && (
          <div className="animate-modal-in border-t border-zinc-200/80 bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              <NavLink
                to="/events"
                className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Events
              </NavLink>
              {user?.role === "ATTENDEE" && (
                <NavLink
                  to="/tickets"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  My Tickets
                </NavLink>
              )}
              {user?.role === "ORGANIZER" && (
                <NavLink
                  to="/organizer"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  Dashboard
                </NavLink>
              )}
              {user?.role === "DOOR_STAFF" && (
                <NavLink
                  to="/checkin"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  Check-In
                </NavLink>
              )}
            </nav>

            <div className="mt-3 border-t border-zinc-200/80 pt-3">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#0F1115]">{user.email}</p>
                    <p className="text-[11px] font-medium text-[#FF4D2A]">
                      {formatRoleLabel(user.role)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-[#0F1115] active:scale-[0.98]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="rounded-full border border-zinc-200 px-3 py-2 text-center text-sm font-medium text-[#0F1115]"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-full bg-[#FF4D2A] px-3 py-2 text-center text-sm font-semibold text-white"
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
        className="animate-fade-slide-up mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6"
      >
        {children}
      </main>

      {location.pathname !== "/" && (
        <footer className="border-t border-zinc-200/80 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3">
              <EvtickLogo />
              <span className="text-zinc-400">© {new Date().getFullYear()}</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/events" className="transition-colors hover:text-[#0F1115]">
                Events
              </Link>
              <Link to="/login" className="transition-colors hover:text-[#0F1115]">
                Sign in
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
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
