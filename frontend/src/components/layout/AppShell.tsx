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

function rolePillClass(role: string) {
  if (role === "ORGANIZER") return "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";
  if (role === "DOOR_STAFF") return "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]";
  return "border-[#E7E5E4] bg-stone-100 text-[#57534E]";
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

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-stone-100 text-[#111111]"
        : "text-[#57534E] hover:bg-stone-100/70 hover:text-[#111111]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#111111]">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" aria-label="evtick home" className="shrink-0">
              <EvtickLogo />
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              <NavLink to="/events" className={navLinkClass}>
                Events
              </NavLink>
              {user?.role === "ATTENDEE" && (
                <NavLink to="/tickets" className={navLinkClass}>
                  <Ticket className="h-4 w-4" strokeWidth={1.75} />
                  My Tickets
                </NavLink>
              )}
              {user?.role === "ORGANIZER" && (
                <NavLink to="/organizer" className={navLinkClass}>
                  <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
                  Dashboard
                </NavLink>
              )}
              {user?.role === "DOOR_STAFF" && (
                <NavLink to="/checkin" className={navLinkClass}>
                  <QrCode className="h-4 w-4" strokeWidth={1.75} />
                  Check-In
                </NavLink>
              )}
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2 text-xs">
                  <span className="max-w-[180px] truncate text-[#57534E]">{user.email}</span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${rolePillClass(
                      user.role
                    )}`}
                  >
                    {formatRoleLabel(user.role)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E7E5E4] bg-white px-3 py-1.5 text-xs font-medium text-[#111111] transition-colors hover:bg-stone-50"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-md px-3 py-1.5 text-sm font-medium text-[#57534E] transition-colors hover:text-[#111111]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-[#111111] px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#292524]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E7E5E4] bg-white text-[#111111] md:hidden"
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
          <div className="border-t border-[#E7E5E4] bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              <NavLink to="/events" className={navLinkClass}>
                Events
              </NavLink>
              {user?.role === "ATTENDEE" && (
                <NavLink to="/tickets" className={navLinkClass}>
                  My Tickets
                </NavLink>
              )}
              {user?.role === "ORGANIZER" && (
                <NavLink to="/organizer" className={navLinkClass}>
                  Dashboard
                </NavLink>
              )}
              {user?.role === "DOOR_STAFF" && (
                <NavLink to="/checkin" className={navLinkClass}>
                  Check-In
                </NavLink>
              )}
            </nav>

            <div className="mt-3 border-t border-[#E7E5E4] pt-3">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#111111]">{user.email}</p>
                    <p className="text-[11px] text-[#57534E]">{formatRoleLabel(user.role)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-md border border-[#E7E5E4] px-3 py-1.5 text-xs font-medium text-[#111111]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="rounded-md border border-[#E7E5E4] px-3 py-2 text-center text-sm font-medium text-[#111111]"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-md bg-[#111111] px-3 py-2 text-center text-sm font-medium text-white"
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
        className="animate-page-enter mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6"
      >
        {children}
      </main>

      <footer className="border-t border-[#E7E5E4] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-[#57534E] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <EvtickLogo />
            <span className="text-[#A8A29E]">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/events" className="transition-colors hover:text-[#111111]">
              Events
            </Link>
            <Link to="/login" className="transition-colors hover:text-[#111111]">
              Sign in
            </Link>
            <a
              href="http://localhost:8000/api/docs/"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[#111111]"
            >
              API Docs
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
