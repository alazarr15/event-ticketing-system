import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { useAuth } from "../../context/AuthContext";
import type { UserRole } from "../../types/api";

function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "ORGANIZER":
      return "/organizer";
    case "DOOR_STAFF":
      return "/checkin";
    default:
      return "/";
  }
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-sm mx-auto py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="text-sm text-neutral-600 mt-1">
        Access your tickets, event dashboard, or door scanner.
      </p>

      {error && (
        <div className="mt-4">
          <StatusBanner tone="error" title="Sign in failed" message={error} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-neutral-800">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="login-password" className="block text-sm font-medium text-neutral-800">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-4 text-sm text-neutral-600 text-center">
        New attendee?{" "}
        <Link to="/register" className="font-medium text-neutral-900 underline">
          Create an account
        </Link>
      </p>
    </section>
  );
}
