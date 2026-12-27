import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { StatusBanner } from "../../components/ui/StatusBanner";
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
    <section className="mx-auto max-w-md py-4 sm:py-8">
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-lg shadow-zinc-900/5 sm:p-8">
        <div className="mb-1 inline-flex h-1 w-10 rounded-full bg-[#FF4D2A]" />
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F1115]">Create account</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Sign up as an attendee to claim tickets and store QR passes.
        </p>

        {error && (
          <div className="mt-4">
            <StatusBanner tone="error" title="Registration failed" message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-first" className="block text-sm font-medium text-[#0F1115]">
                First name
              </label>
              <input
                id="reg-first"
                type="text"
                autoComplete="given-name"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                placeholder="Selam"
              />
            </div>
            <div>
              <label htmlFor="reg-last" className="block text-sm font-medium text-[#0F1115]">
                Last name
              </label>
              <input
                id="reg-last"
                type="text"
                autoComplete="family-name"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                placeholder="Bekele"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-[#0F1115]">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-[#0F1115]">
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
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3.5 py-2.5 pr-10 text-sm text-[#0F1115] placeholder:text-zinc-400 transition-colors focus:border-[#FF4D2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2A]/20"
                placeholder="At least 8 characters"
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
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#FF4D2A] px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#E63E1C] active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-zinc-500">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-[#0F1115] underline underline-offset-2 hover:text-[#FF4D2A]"
        >
          Sign in
        </Link>
      </p>
    </section>
  );
}
