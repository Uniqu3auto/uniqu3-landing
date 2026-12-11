"use client";

import { useState } from "react";

import { AuthCard, CardHeader } from "@/components/AuthCard";
import { getSupabase } from "@/lib/supabase";
import type { Role } from "@/lib/types";

export function ForgotPassword({ role }: { role: Role }) {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim().toLowerCase();
    const supabase = getSupabase();
    if (!supabase) {
      setError("Account service isn't configured for this build.");
      return;
    }
    setPending(true);
    setError(null);
    const origin = window.location.origin;
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/login/${role}/reset-password/`,
    });
    setPending(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setMessage("If an account exists for that email, we sent a reset link.");
  }

  return (
    <AuthCard role={role}>
      <CardHeader role={role} />
      <p className="role-label">{role}</p>
      <h1>Reset password</h1>
      <form onSubmit={onSubmit}>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        {message ? <p className="form-ok" role="status">{message}</p> : null}
        <button className="btn-gold" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send reset link"}
        </button>
      </form>
      <p className="card-foot">
        <a href={`/login/${role}`}>Back to sign in</a>
      </p>
    </AuthCard>
  );
}
