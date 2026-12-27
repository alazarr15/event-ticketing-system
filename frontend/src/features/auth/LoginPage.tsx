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
      <div className="rounded-lg border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">Sign in</h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Enter your credentials to access your evtick workspace.
        </p>

        {error && (
          <div className="mt-4">
            <StatusBanner tone="error" title="Sign in failed" message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#111111]">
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
              className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-[#111111]">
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
                className="w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 pr-9 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                placeholder="Enter password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A8A29E] transition-colors hover:text-[#111111]"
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
            className="w-full rounded-md bg-[#111111] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#292524] disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E7E5E4] pt-5">
          <p className="text-xs font-medium text-[#57534E]">Quick Demo Accounts</p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {EVTICK_DEMO_LOGINS.map((demo) => (
              <button
                key={demo.role}
                type="button"
                onClick={() => prefillDemo(demo)}
                className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                  selectedDemo === demo.role
                    ? "border-[#111111] bg-stone-100 text-[#111111]"
                    : "border-[#E7E5E4] bg-white text-[#57534E] hover:border-stone-400 hover:text-[#111111]"
                }`}
              >
                {demo.label}
              </button>
            ))}
          </div>
          {selectedDemo && (
            <p className="mt-2 text-xs text-[#57534E]">
              Pre-filled <span className="font-mono text-[#111111]">{email}</span> — click{" "}
              <span className="font-medium text-[#111111]">Sign in</span> to continue.
            </p>
          )}
        </div>
      </div>

      <p className="mt-4 text-center text-sm text-[#57534E]">
        New attendee?{" "}
        <Link to="/register" className="font-medium text-[#111111] underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </section>
  );
}
