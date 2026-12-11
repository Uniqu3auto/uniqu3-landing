"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { isAccountRole, roleLabel, type AccountRole } from "@/lib/account-role";
import { COMING_SOON_SIGN_IN } from "@/lib/copy";
import { startGoogleSignIn } from "@/lib/google-signin";
import { getSupabase } from "@/lib/supabase";

type Mode = "signin" | "signup";

/**
 * The side a sign-up belongs to is the side of the page it is submitted from.
 * /login/customer/... is always "customer" and /login/mechanic/... is always
 * "mechanic", whatever the component prop, saved state, or the Google
 * remembered-role value in localStorage says. Falls back to the prop only on a
 * path that names neither side.
 */
export function signupRoleForPath(pathname: string, fallback: AccountRole): AccountRole {
  const side = /^\/login\/(customer|mechanic)(\/|$)/.exec(pathname)?.[1];
  return isAccountRole(side) ? side : fallback;
}


export function RoleAuth({
  role,
  initialMode = "signin",
}: {
  role: AccountRole;
  initialMode?: Mode;
}) {
  const router = useRouter();
  const mechanic = role === "mechanic";
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [blocked, setBlocked] = useState<AccountRole | null>(null);

  function soon() {
    setError("");
    setNote(COMING_SOON_SIGN_IN);
  }

  async function onGoogle() {
    setError("");
    setNote("");
    setPending(true);
    const message = await startGoogleSignIn(signupRoleForPath(window.location.pathname, role));
    if (message) {
      setPending(false);
      setError(message);
    }
  }

  async function onEmail(event: React.FormEvent) {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase) {
      setError("Account service isn't configured for this build.");
      return;
    }
    setPending(true);
    setError("");
    if (mode === "signup") {
      const fullName = `${firstName} ${lastName}`.trim();
      const digits = phone.replace(/\D/g, "");
      if (fullName.length < 2) {
        setPending(false);
        setError("Enter your name.");
        return;
      }
      if (digits.length < 10) {
        setPending(false);
        setError("Enter a phone number with at least 10 digits.");
        return;
      }
      const signupRole = signupRoleForPath(window.location.pathname, role);
      const { data, error: signError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { role: signupRole, full_name: fullName, phone: phone.trim() },
          emailRedirectTo: `${window.location.origin}/login/${signupRole}/`,
        },
      });
      setPending(false);
      if (signError) {
        setError(signError.message.toLowerCase().includes("already")
          ? "An account with that email already exists. Sign in instead."
          : signError.message);
        return;
      }
      if (!data.session) {
        setError("Check your email to confirm the account, then sign in.");
        return;
      }
      router.push(`/login/${signupRole}/zip`);
      return;
    }

    const { data, error: signError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (signError || !data.user) {
      setPending(false);
      setError("Email or password is incorrect.");
      return;
    }
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
    setPending(false);
    if (profile?.role && profile.role !== role) {
      setBlocked(profile.role as AccountRole);
      return;
    }
    router.push(`/login/${role}/zip`);
  }

  const shell = mechanic ? "theme-mechanic" : "theme-customer";

  if (blocked) {
    return (
      <div className={`${shell} min-h-dvh px-5 py-8`}>
        <div className="mx-auto w-full max-w-[440px]">
          <h1 className="text-2xl font-semibold">This is a {blocked} account</h1>
          <p className="mt-3 text-sm" data-testid="role-blocked">
            A {blocked} account can&apos;t use {role} pages.
          </p>
          <a className="btn-gold mt-6 inline-flex" href={`/login/${blocked}/zip`}>
            Continue to your {blocked} side
          </a>
        </div>
      </div>
    );
  }

  return (
    <div id="main" data-theme={mechanic ? "mechanic" : "customer"} className={`${shell} min-h-dvh px-5 py-8`}>
      <div className="mx-auto w-full max-w-[440px]">
        <div className="flex items-center justify-between gap-3">
          <p className="notranslate text-sm font-semibold" translate="no">
            Uniqu<span className="text-gold">3</span>
          </p>
          <Link href="/login" className="text-sm">
            Switch role
          </Link>
        </div>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-gold">{roleLabel(role)}</p>
        <div className="auth-panel mt-3 rounded-3xl p-6" data-testid={`${role}-${mode === "signup" ? "create" : "signin"}`}>
          <h1 className="text-2xl font-semibold">{mode === "signin" ? "Sign in" : "Create account"}</h1>
          <div className="mt-5 space-y-3">
            <button type="button" className="auth-social" onClick={() => void onGoogle()} disabled={pending}>
              <img className="auth-brand auth-brand-google" src="/brand/signin/google-g.svg" alt="" aria-hidden />
              Continue with Google
            </button>
            <button type="button" className="auth-social" onClick={soon}>
              <img
                className="auth-brand auth-brand-apple"
                src={mechanic ? "/brand/signin/apple-white.svg" : "/brand/signin/apple-black.svg"}
                alt=""
                aria-hidden
              />
              Continue with Apple
            </button>
            <button type="button" className="auth-social" onClick={soon}>
              <img className="auth-brand auth-brand-yahoo" src="/brand/signin/yahoo.svg" alt="" aria-hidden />
              Continue with Yahoo
            </button>
            <button type="button" className="auth-social" onClick={soon}>
              Continue with phone number
            </button>
          </div>
          {note ? (
            <p className="mt-3 text-sm" role="status">
              {note}
            </p>
          ) : null}
          <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-[0.16em] opacity-70">
            <span className="theme-line h-px flex-1" />
            OR
            <span className="theme-line h-px flex-1" />
          </div>
          <form onSubmit={onEmail} className="space-y-3">
            {mode === "signup" ? (
              <>
                <Field label="First name" value={firstName} onChange={setFirstName} autoComplete="given-name" />
                <Field label="Last name" value={lastName} onChange={setLastName} autoComplete="family-name" />
                <Field label="Phone number" value={phone} onChange={setPhone} type="tel" autoComplete="tel" />
              </>
            ) : null}
            <Field label="Email" value={email} onChange={setEmail} type="email" autoComplete="email" />
            <Field
              label="Password"
              value={password}
              onChange={setPassword}
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
            />
            <button type="button" className="block w-full text-left text-sm" onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? "Hide password" : "Show password"}
            </button>
            {mode === "signup" ? <p className="text-sm opacity-80">Use at least 8 characters.</p> : null}
            {error ? (
              <p role="alert" className="text-sm text-[#8c2f2f]">
                {error}
              </p>
            ) : null}
            <button className="btn-gold w-full" disabled={pending} type="submit">
              {pending ? "Please wait…" : mode === "signin" ? "Continue" : "Create account"}
            </button>
          </form>
          <button
            type="button"
            className="mt-5 w-full text-center text-sm"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError("");
              setNote("");
            }}
          >
            {mode === "signin" ? "New here? Create account" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input
        className="auth-input mt-1"
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
        minLength={type === "password" ? 8 : undefined}
      />
    </label>
  );
}
