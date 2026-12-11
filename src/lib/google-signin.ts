"use client";

import { isAccountRole, type AccountRole } from "@/lib/account-role";
import { getSupabase } from "@/lib/supabase";

export const OAUTH_ROLE_KEY = "uniqu3.oauth.role";
export const OAUTH_CALLBACK_PATH = "/auth/callback/";

export const GOOGLE_SIGN_IN_FAILED =
  "Google sign-in didn\u2019t finish. Please try again or use email.";

/** Remembers the side (customer or mechanic) and sends the browser to Google. */
export async function startGoogleSignIn(role: AccountRole): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return "Account service isn't configured for this build.";
  try {
    window.localStorage.setItem(OAUTH_ROLE_KEY, role);
  } catch {
    /* ignore */
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}${OAUTH_CALLBACK_PATH}` },
  });
  if (error) return GOOGLE_SIGN_IN_FAILED;
  return null;
}

export function readRememberedRole(): AccountRole | null {
  try {
    const value = window.localStorage.getItem(OAUTH_ROLE_KEY);
    return isAccountRole(value) ? value : null;
  } catch {
    return null;
  }
}

export function clearRememberedRole() {
  try {
    window.localStorage.removeItem(OAUTH_ROLE_KEY);
  } catch {
    /* ignore */
  }
}
