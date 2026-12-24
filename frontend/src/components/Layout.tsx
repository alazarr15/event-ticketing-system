import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  ScanLine,
  Ticket,
  X,
} from "lucide-react";
import { RoleBadge } from "./Badge";
import { defaultRouteForRole, useAuth } from "../lib/auth";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "bg-teal-50 text-[#0F766E]"
        : "text-[#6B6A65] hover:bg-stone-100 hover:text-[#141413]"
    }`;

  const renderLinks = (onClick?: () => void) => (
    <>
      <NavLink to="/events" className={navLinkClass} onClick={onClick}>
        <CalendarDays className="h-4 w-4" />
        Events
      </NavLink>
      {user?.role === "ATTENDEE" && (
        <NavLink to="/tickets" className={navLinkClass} onClick={onClick}>
          <Ticket className="h-4 w-4" />
          My Tickets
        </NavLink>
      )}
      {user?.role === "ORGANIZER" && (
        <NavLink to="/organizer" className={navLinkClass} onClick={onClick}>
          <LayoutDashboard className="h-4 w-4" />
          Organizer
        </NavLink>
      )}
      {user?.role === "STAFF" && (
        <NavLink to="/staff" className={navLinkClass} onClick={onClick}>
          <ScanLine className="h-4 w-4" />
          Door Check-In
        </NavLink>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4]">
      <header className="sticky top-0 z-30 border-b border-[#E7E5E0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              to={user ? defaultRouteForRole(user.role) : "/events"}
              className="flex items-center gap-2.5 text-[#141413]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm">
                <QrCode className="h-5 w-5" />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight">GatePass</span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">{renderLinks()}</nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2.5 rounded-full border border-[#E7E5E0] bg-[#F8F7F4] py-1 pl-3 pr-1.5">
                  <span className="text-sm font-medium text-[#141413]">{user.full_name}</span>
                  <RoleBadge role={user.role} />
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E0] bg-white px-3 py-2 text-sm font-medium text-[#6B6A65] transition hover:border-stone-300 hover:text-[#141413]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#6B6A65] transition hover:text-[#141413]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#115E59]"
                >
                  Create account
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E7E5E0] text-[#141413] md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#E7E5E0] bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1">{renderLinks(() => setMobileOpen(false))}</nav>
            <div className="mt-4 border-t border-[#E7E5E0] pt-4">
              {user ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#141413]">{user.full_name}</p>
                      <p className="text-xs text-[#6B6A65]">{user.email}</p>
                    </div>
                    <RoleBadge role={user.role} />
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#E7E5E0] px-3 py-2.5 text-sm font-medium text-[#141413]"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center rounded-lg border border-[#E7E5E0] px-3 py-2.5 text-sm font-semibold text-[#141413]"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center rounded-lg bg-[#0F766E] px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>

      <footer className="border-t border-[#E7E5E0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-[#6B6A65] sm:flex-row sm:px-6">
          <p>GatePass Event Ticketing System — Brothers IT PLC Assessment</p>
          <p>Simulated payments · Atomic ticket inventory · Single-use QR verification</p>
        </div>
      </footer>
    </div>
  );
}
