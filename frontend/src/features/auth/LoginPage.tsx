import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Sparkles } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { EvtickLogo } from "../../components/ui/EvtickLogo";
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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<UserRole | null>(null);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    const user = await login(targetEmail.trim(), targetPassword);
    navigate(getHomePathForRole(user.role), { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await performLogin(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demo: (typeof EVTICK_DEMO_LOGINS)[number]) => {
    setError(null);
    setEmail(demo.email);
    setPassword(demo.password);
    setDemoLoading(demo.role);
    try {
      await performLogin(demo.email, demo.password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <section className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-[#E7E4DF] bg-white shadow-[0_24px_60px_-24px_rgba(17,17,16,0.16)] md:grid-cols-12">
      {/* Left dark brand panel */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-[#111110] bg-dot-grid-dark p-8 text-white md:col-span-5">
        <div
          aria-hidden="true"
          className="animate-orb pointer-events-none absolute -bottom-20 -right-20 h-60 w-60 rounded-full bg-[#FF4D29]/25 blur-3xl"
        />
        <div className="relative">
          <EvtickLogo dark />
          <h2 className="mt-8 text-3xl font-bold leading-tight tracking-tight">
            One account.
            <span className="block font-serif text-4xl font-normal italic text-[#FF4D29]">
              Every moment.
            </span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-400">
            Sign in once and evtick routes you straight to your workspace — attendee wallet,
            organizer studio, or door scanner.
          </p>
        </div>

        <div className="relative mt-10 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-neutral-300 backdrop-blur-xs">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF4D29]" />
          <span>Backend-enforced RBAC & JWT sessions</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="p-6 sm:p-10 md:col-span-7">
        <h1 className="text-2xl font-bold tracking-tight text-[#111110]">Welcome back</h1>
        <p className="mt-1 text-sm text-neutral-500">Sign in to continue to evtick.</p>

        {error && (
          <div className="mt-4">
            <StatusBanner tone="error" title="Sign in failed" message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
              placeholder="you@evtick.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 pr-10 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-neutral-700"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || demoLoading !== null}
            className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#111110] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF4D29] hover:shadow-md disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Sign in"}
            {!submitting && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
          </button>
        </form>

        {/* One-click demo accounts */}
        <div className="mt-7 border-t border-[#E7E4DF] pt-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            <Sparkles className="h-3.5 w-3.5 text-[#FF4D29]" />
            Instant demo access
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {EVTICK_DEMO_LOGINS.map((demo) => (
              <button
                key={demo.role}
                type="button"
                disabled={submitting || demoLoading !== null}
                onClick={() => void handleDemoLogin(demo)}
                className="rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3 py-2.5 text-left transition hover:border-[#111110] hover:bg-white disabled:opacity-50"
              >
                <p className="text-xs font-bold text-[#111110]">
                  {demoLoading === demo.role ? "Entering..." : demo.label}
                </p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-neutral-500">
                  {demo.email}
                </p>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-neutral-500">
          New to evtick?{" "}
          <Link to="/register" className="font-semibold text-[#111110] underline hover:text-[#FF4D29]">
            Create an attendee account
          </Link>
        </p>
      </div>
    </section>
  );
}
