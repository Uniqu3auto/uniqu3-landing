"use client";

import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import { isAccountRole, type AccountRole } from "@/lib/account-role";
import {
  clearRememberedRole,
  GOOGLE_SIGN_IN_FAILED,
  readRememberedRole,
} from "@/lib/google-signin";
import { getSupabase } from "@/lib/supabase";

type Outcome =
  | { kind: "working" }
  | { kind: "error"; message: string; role: AccountRole | null }
  | { kind: "blocked"; actual: AccountRole; started: AccountRole };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Waits for the Supabase client to finish the PKCE (?code=) or implicit (#access_token=) return. */
async function waitForSession(supabase: SupabaseClient): Promise<Session | null> {
  for (let i = 0; i < 40; i++) {
    const { data } = await supabase.auth.getSession();
    if (data.session) return data.session;
    await sleep(250);
  }
  return null;
}

async function readProfileRole(supabase: SupabaseClient, userId: string): Promise<AccountRole | null> {
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return isAccountRole(data?.role) ? data.role : null;
}

export function AuthCallback() {
  const [outcome, setOutcome] = useState<Outcome>({ kind: "working" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const remembered = readRememberedRole();
      const fail = (message = GOOGLE_SIGN_IN_FAILED) => {
        if (!cancelled) setOutcome({ kind: "error", message, role: remembered });
      };
      const supabase = getSupabase();
      if (!supabase) {
        fail("Account service isn't configured for this build.");
        return;
      }
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      if (query.get("error") || hash.get("error")) {
        const code = query.get("error") || hash.get("error");
        fail(code === "access_denied" ? "Google sign-in was cancelled." : GOOGLE_SIGN_IN_FAILED);
        return;
      }

      const session = await waitForSession(supabase);
      if (!session) {
        fail();
        return;
      }
      const user = session.user;

      let profileRole = await readProfileRole(supabase, user.id);
      if (!profileRole) {
        // New Google account: create the profile with the side they started from,
        // the same role email sign-up stores.
        const { data, error } = await supabase.rpc("ensure_profile", { p_role: remembered ?? "customer" });
        if (!error && isAccountRole(data)) profileRole = data;
        if (!profileRole) profileRole = await readProfileRole(supabase, user.id);
      } else {
        // Existing account: fill in a missing name or email from Google, never the role.
        const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
        const name = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : "";
        const { data: current } = await supabase.from("profiles").select("full_name, email").eq("id", user.id).maybeSingle();
        const patch: Record<string, string> = {};
        if (current && !current.full_name && name.trim()) patch.full_name = name.trim();
        if (current && !current.email && user.email) patch.email = user.email;
        if (Object.keys(patch).length) await supabase.from("profiles").update(patch).eq("id", user.id);
      }

      if (cancelled) return;
      clearRememberedRole();

      if (!profileRole) {
        // The profile could not be created (for example the Google sign-in
        // database update has not been run yet). Don't leave a half session.
        await supabase.auth.signOut();
        fail("We couldn\u2019t finish setting up your account with Google. Please use email for now.");
        return;
      }

      const started = remembered ?? profileRole;
      if (profileRole !== started) {
        setOutcome({ kind: "blocked", actual: profileRole, started });
        return;
      }
      // Same place email sign-in sends each role.
      window.location.replace(`/login/${profileRole}/zip/`);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const shell = "theme-customer";
  return (
    <div id="main" className={`${shell} min-h-dvh px-5 py-8`}>
      <div className="mx-auto w-full max-w-[440px]">
        <p className="notranslate text-sm font-semibold" translate="no">
          Uniqu<span className="text-gold">3</span>
        </p>
        {outcome.kind === "working" ? (
          <p className="mt-8 text-base" role="status" data-testid="auth-callback-status">
            Finishing Google sign-in…
          </p>
        ) : null}
        {outcome.kind === "error" ? (
          <div className="mt-8">
            <p className="text-base" role="alert" data-testid="auth-callback-error">
              {outcome.message}
            </p>
            <a className="btn-gold mt-6 inline-flex" href={`/login/${outcome.role ?? "customer"}/`}>
              Back to sign in
            </a>
          </div>
        ) : null}
        {outcome.kind === "blocked" ? (
          <div className="mt-8">
            <h1 className="text-2xl font-semibold">This is a {outcome.actual} account</h1>
            <p className="mt-3 text-sm" data-testid="role-blocked">
              A {outcome.actual} account can&apos;t use {outcome.started} pages.
            </p>
            <a className="btn-gold mt-6 inline-flex" href={`/login/${outcome.actual}/zip/`}>
              Continue to your {outcome.actual} side
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}
