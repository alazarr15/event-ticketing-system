import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="font-semibold tracking-tight">
            EventTicketing
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {user ? (
              <>
                <span className="text-neutral-500">{user.email} ({user.role})</span>
                <button onClick={logout} className="text-neutral-900 underline">
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" className="font-medium">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
