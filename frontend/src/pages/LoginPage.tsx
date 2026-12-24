import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Loader2, Lock, Mail, Sparkles } from "lucide-react";
import { ApiError } from "../lib/api";
import { defaultRouteForRole, useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";

const DEMO_ACCOUNTS = [
  {
    label: "Organizer",
    name: "Selam Bekele",
    email: "organizer@gatepass.demo",
    note: "Create, publish & track events",
    accent: "border-teal-200 hover:bg-teal-50/70",
  },
  {
    label: "Attendee",
    name: "Hana Girma",
    email: "attendee@gatepass.demo",
    note: "Browse, buy & view QR tickets",
    accent: "border-sky-200 hover:bg-sky-50/70",
  },
  {
    label: "Door Staff",
    name: "Abel Kebede",
    email: "staff@gatepass.demo",
    note: "Scan & check in tickets",
    accent: "border-amber-200 hover:bg-amber-50/70",
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      push(`Welcome back, ${user.full_name}!`, "success");
      navigate(defaultRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("DemoPass123!");
    setError("");
  };

  return (
    <div className="mx-auto grid max-w-4xl items-start gap-8 py-4 lg:grid-cols-12">
      <div className="rounded-2xl border border-[#E7E5E0] bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141413]">Sign in to GatePass</h1>
          <p className="mt-1.5 text-sm text-[#6B6A65]">
            Access your tickets, organizer dashboard, or door check-in console.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#141413]">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6A65]" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#E7E5E0] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#141413] outline-none transition focus:border-[#0F766E] focus:ring-3 focus:ring-teal-500/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-[#141413]">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6A65]" />
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E7E5E0] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#141413] outline-none transition focus:border-[#0F766E] focus:ring-3 focus:ring-teal-500/15"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#115E59] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#6B6A65]">
          New attendee?{" "}
          <Link to="/register" className="font-semibold text-[#0F766E] hover:underline">
            Create a free account
          </Link>
        </p>
      </div>

      <aside className="rounded-2xl border border-[#E7E5E0] bg-white p-6 shadow-sm lg:col-span-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#141413]">
          <Sparkles className="h-4 w-4 text-[#0F766E]" />
          Sample Demo Logins
        </div>
        <p className="mb-4 text-xs leading-relaxed text-[#6B6A65]">
          Click any role below to autofill credentials. All seeded demo accounts use password{" "}
          <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-[#141413]">
            DemoPass123!
          </code>
          .
        </p>
        <div className="space-y-2.5">
          {DEMO_ACCOUNTS.map((acct) => (
            <button
              key={acct.email}
              type="button"
              onClick={() => fillDemo(acct.email)}
              className={`flex w-full flex-col rounded-xl border bg-[#F8F7F4]/60 p-3.5 text-left transition ${acct.accent}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#141413]">{acct.label}</span>
                <span className="text-xs font-medium text-[#6B6A65]">{acct.name}</span>
              </div>
              <span className="mt-0.5 font-mono text-xs text-[#0F766E]">{acct.email}</span>
              <span className="mt-1 text-xs text-[#6B6A65]">{acct.note}</span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
