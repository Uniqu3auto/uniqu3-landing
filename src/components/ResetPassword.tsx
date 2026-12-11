"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { AuthCard, CardHeader } from "@/components/AuthCard";
import { useAuth } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import type { Role } from "@/lib/types";

export function ResetPassword({ role }: { role: Role }) {
  const router = useRouter();
  const { status, session } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const ready = status === "ready" && Boolean(session);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    const supabase = getSupabase();
    if (!supabase) return;
    setPending(true);
    setError(null);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    router.push(`/login/${role}/zip`);
  }

  return (
    <AuthCard role={role}>
      <CardHeader role={role} />
      <p className="role-label">{role}</p>
      <h1>Choose a new password</h1>
      {ready ? (
        <form onSubmit={onSubmit}>
          <label className="field">
            <span>New password</span>
            <input name="password" type="password" autoComplete="new-password" required minLength={8} />
          </label>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="btn-gold" type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save password"}
          </button>
        </form>
      ) : (
        <p className="lede">Open the reset link from your email on this device.</p>
      )}
    </AuthCard>
  );
}
