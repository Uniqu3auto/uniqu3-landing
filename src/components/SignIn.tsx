"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { AuthCard, CardHeader } from "@/components/AuthCard";
import { useAuth } from "@/lib/auth";
import { COMING_SOON_SIGN_IN } from "@/lib/copy";
import { startGoogleSignIn } from "@/lib/google-signin";
import { getSupabase } from "@/lib/supabase";
import type { Role } from "@/lib/types";

const SOCIAL = [
  ["G", "Continue with Google"],
  ["A", "Continue with Apple"],
  ["Y", "Continue with Yahoo"],
] as const;

export function SignIn({ role }: { role: Role }) {
  const router = useRouter();
  const { configured } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [soon, setSoon] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [blockedRole, setBlockedRole] = useState<Role | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    const supabase = getSupabase();
    if (!supabase) {
      setError("Account service isn't configured for this build.");
      return;
    }
    setPending(true);
    setError(null);
    const { data: signed, error: signError } = await supabase.auth.signInWithPassword({ email, password });
    if (signError || !signed.user) {
      setPending(false);
      setError(signError?.message?.toLowerCase().includes("invalid")
        ? "Email or password is incorrect."
        : (signError?.message ?? "Could not sign in."));
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", signed.user.id)
      .single();
    setPending(false);
    if (profile?.role && profile.role !== role) {
      setBlockedRole(profile.role as Role);
      return;
    }
    router.push(`/login/${role}/zip`);
  }

  if (blockedRole) {
    return (
      <AuthCard role={role}>
        <CardHeader role={role} />
        <h1>This is a {blockedRole} account</h1>
        <p className="lede" data-testid="role-blocked">
          A {blockedRole} account can&apos;t use {role} pages.
        </p>
        <a className="btn-gold" href={`/login/${blockedRole}/zip`}>
          Continue to your {blockedRole} side
        </a>
      </AuthCard>
    );
  }

  return (
    <AuthCard role={role}>
      <CardHeader role={role} />
      <p className="role-label">{role}</p>
      <h1>Sign in</h1>
      {!configured ? <p className="form-error">Account service isn&apos;t configured for this build.</p> : null}
      <div className="social-list">
        {SOCIAL.map(([mark, label]) => (
          <button
            key={label}
            type="button"
            className="social"
            onClick={() => {
              if (mark !== "G") {
                setSoon(true);
                return;
              }
              setSoon(false);
              setPending(true);
              void startGoogleSignIn(role).then((message) => {
                if (message) {
                  setPending(false);
                  setError(message);
                }
              });
            }}
          >
            <span className="social-mark">{mark}</span>
            <span>{label}</span>
            <span />
          </button>
        ))}
        <button type="button" className="social social-plain" onClick={() => setSoon(true)}>
          Continue with phone number
        </button>
      </div>
      {soon ? (
        <p className="soon-note" role="status">
          {COMING_SOON_SIGN_IN}
        </p>
      ) : null}
      <div className="or" aria-hidden="true">
        <span>OR</span>
      </div>
      <form onSubmit={onSubmit} noValidate={false}>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            minLength={8}
          />
        </label>
        <button type="button" className="text-button" aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
          Show password
        </button>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <button className="btn-gold" type="submit" disabled={pending}>
          {pending ? "Continuing…" : "Continue"}
        </button>
      </form>
      <p className="card-foot">
        <a href={`/login/${role}/create-account`}>New here? Create account</a>
      </p>
    </AuthCard>
  );
}
