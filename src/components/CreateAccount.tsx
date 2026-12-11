"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { AuthCard, CardHeader } from "@/components/AuthCard";
import { getSupabase } from "@/lib/supabase";
import type { Role } from "@/lib/types";

export function CreateAccount({ role }: { role: Role }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const fullName = String(data.get("full_name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    const digits = phone.replace(/\D/g, "");
    if (fullName.length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (digits.length < 10 || digits.length > 15) {
      setError("Enter a phone number with at least 10 digits.");
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setError("Account service isn't configured for this build.");
      return;
    }
    setPending(true);
    setError(null);
    const origin = window.location.origin;
    const { data: created, error: signError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role, full_name: fullName, phone },
        emailRedirectTo: `${origin}/login/${role}/`,
      },
    });
    setPending(false);
    if (signError) {
      const message = signError.message.toLowerCase().includes("already")
        ? "An account with that email already exists. Sign in instead."
        : signError.message;
      setError(message);
      return;
    }
    if (!created.session) {
      setConfirm(true);
      return;
    }
    router.push(`/login/${role}/zip`);
  }

  return (
    <AuthCard role={role}>
      <CardHeader role={role} />
      <p className="role-label">{role}</p>
      <h1>Create account</h1>
      {confirm ? (
        <p className="lede" role="status">
          Check your email to confirm the account, then sign in. The next screen is your ZIP code.
        </p>
      ) : (
        <form onSubmit={onSubmit}>
          <label className="field">
            <span>Full name</span>
            <input name="full_name" autoComplete="name" required minLength={2} maxLength={120} />
          </label>
          <label className="field">
            <span>Phone number</span>
            <input name="phone" type="tel" autoComplete="tel" required inputMode="tel" />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
            />
          </label>
          <button type="button" className="text-button" aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
            Show password
          </button>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="btn-gold" type="submit" disabled={pending}>
            {pending ? "Creating…" : "Continue"}
          </button>
        </form>
      )}
      <p className="card-foot">
        <a href={`/login/${role}`}>Already have an account? Sign in</a>
      </p>
      <p className="card-foot">
        <a href={`/login/${role}/forgot-password`}>Forgot password?</a>
      </p>
    </AuthCard>
  );
}
