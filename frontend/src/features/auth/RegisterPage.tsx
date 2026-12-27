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
      <div className="rounded-lg border border-[#E7E5E4] bg-white p-6 shadow-xs sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">
          Create account
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Sign up as an attendee to purchase tickets and access QR passes.
        </p>

        {error && (
          <div className="mt-4">
            <StatusBanner tone="error" title="Registration failed" message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-first" className="block text-sm font-medium text-[#111111]">
                First name
              </label>
              <input
                id="reg-first"
                type="text"
                autoComplete="given-name"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                placeholder="Selam"
              />
            </div>
            <div>
              <label htmlFor="reg-last" className="block text-sm font-medium text-[#111111]">
                Last name
              </label>
              <input
                id="reg-last"
                type="text"
                autoComplete="family-name"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                placeholder="Bekele"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-[#111111]">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-[#111111]">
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
                className="w-full rounded-md border border-[#E7E5E4] bg-white px-3 py-2 pr-9 text-sm text-[#111111] placeholder:text-[#A8A29E] focus:border-[#111111] focus:outline-none focus:ring-1 focus:ring-[#111111]"
                placeholder="At least 8 characters"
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
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-[#111111] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#292524] disabled:opacity-50"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-[#57534E]">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-[#111111] underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </section>
  );
}
