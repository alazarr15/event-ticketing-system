import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { EvtickLogo } from "../../components/ui/EvtickLogo";
import { useAuth } from "../../context/AuthContext";

export function RegisterPage() {
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setError("Please fill in your name and email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim();
      await register({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: normalizedEmail,
        password,
      });
      await login(normalizedEmail, password);
      navigate("/events", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-[#E7E4DF] bg-white shadow-[0_24px_60px_-24px_rgba(17,17,16,0.16)] md:grid-cols-12">
      {/* Left brand panel */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-[#111110] bg-dot-grid-dark p-8 text-white md:col-span-5">
        <div
          aria-hidden="true"
          className="animate-orb pointer-events-none absolute -top-16 -left-16 h-60 w-60 rounded-full bg-[#FF4D29]/25 blur-3xl"
        />
        <div className="relative">
          <EvtickLogo dark />
          <h2 className="mt-8 text-3xl font-bold leading-tight tracking-tight">
            Your next night out{" "}
            <span className="font-serif text-4xl font-normal italic text-[#FF4D29]">
              starts here.
            </span>
          </h2>
          <ul className="mt-6 space-y-3 text-xs text-neutral-300">
            {[
              "Instant digital QR passes in your wallet",
              "Real-time seat availability, never oversold",
              "Fast single-use check-in at the door",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D29]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-10 text-xs text-neutral-500">
          Need Organizer or Door Staff access? Use the demo logins on Sign in.
        </p>
      </div>

      {/* Right form panel */}
      <div className="p-6 sm:p-10 md:col-span-7">
        <h1 className="text-2xl font-bold tracking-tight text-[#111110]">Create your account</h1>
        <p className="mt-1 text-sm text-neutral-500">Join evtick as an attendee in seconds.</p>

        {error && (
          <div className="mt-4">
            <StatusBanner tone="error" title="Registration failed" message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-first" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                First name
              </label>
              <input
                id="reg-first"
                type="text"
                autoComplete="given-name"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                placeholder="Selam"
              />
            </div>
            <div>
              <label htmlFor="reg-last" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
                Last name
              </label>
              <input
                id="reg-last"
                type="text"
                autoComplete="family-name"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                placeholder="Bekele"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Email
            </label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-password" className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E7E4DF] bg-[#FAF9F7] px-3.5 py-2.5 pr-10 text-sm transition focus:border-[#111110] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111110]/10"
                placeholder="At least 8 characters"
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
            disabled={submitting}
            className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#111110] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF4D29] hover:shadow-md disabled:opacity-50"
          >
            {submitting ? "Creating account..." : "Create account"}
            {!submitting && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-500">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[#111110] underline hover:text-[#FF4D29]">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
