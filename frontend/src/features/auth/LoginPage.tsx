import React, { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { useAuth } from "../../context/AuthContext";
import { EVTICK_DEMO_LOGINS } from "../../data/mockEvents";
import type { UserRole } from "../../types/api";

function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "ORGANIZER":
      return "/organizer";
    case "DOOR_STAFF":
      return "/checkin";
    default:
      return "/events";
  }
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const submitRef = useRef<HTMLButtonElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState<UserRole | null>(null);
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

  const prefillDemo = (demo: (typeof EVTICK_DEMO_LOGINS)[number]) => {
    setError(null);
    setEmail(demo.email);
    setPassword(demo.password);
    setSelectedDemo(demo.role);
    submitRef.current?.focus();
  };

  return (
    <section className="mx-auto max-w-md py-4 sm:py-8">
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-lg shadow-zinc-900/5 sm:p-8">
        <div className="mb-1 inline-flex h-1 w-10 rounded-full bg-[#FF4D2A]" />
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F1115]">Sign in</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Enter your credentials to open your evtick workspace.
        </p>

        {error && (
          <div className="mt-4">
            <StatusBanner tone="error" title="Sign in failed" message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#0F1115]">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSelectedDemo(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-[#0F1115]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setSelectedDemo(null);
                }}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 pr-10 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                placeholder="Enter password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-[#0F1115]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          <button
            ref={submitRef}
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#FF4D2A] px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 border-t border-zinc-200/80 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Quick Demo Access
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {EVTICK_DEMO_LOGINS.map((demo) => (
              <button
                key={demo.role}
                type="button"
                onClick={() => prefillDemo(demo)}
                className={`rounded-full border px-2.5 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                  selectedDemo === demo.role
                    ? "border-[#FF4D2A] bg-[#FF4D2A]/10 text-[#E63E1C]"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-white hover:text-[#0F1115]"
                }`}
              >
                {demo.label}
              </button>
            ))}
          </div>
          {selectedDemo && (
            <p className="animate-fade-slide-up mt-2.5 text-xs text-zinc-500">
              Pre-filled <span className="font-mono font-medium text-[#0F1115]">{email}</span> — click{" "}
              <span className="font-semibold text-[#0F1115]">Sign in</span> to continue.
            </p>
          )}
        </div>
      </div>

      <p className="mt-4 text-center text-sm text-zinc-500">
        New attendee?{" "}
        <Link
          to="/register"
          className="font-semibold text-[#0F1115] underline underline-offset-2 hover:text-[#FF4D2A]"
        >
          Create an account
        </Link>
      </p>
    </section>
  );
}
