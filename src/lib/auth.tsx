"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";

import { getSupabase } from "@/lib/supabase";
import type { Profile } from "@/lib/types";

const PROFILE_COLUMNS =
  "id, role, full_name, email, phone, street, apt, city, state, zip, marketing_opt_in, years_experience, services, is_admin, created_at";

type AuthState = {
  status: "loading" | "ready";
  configured: boolean;
  session: Session | null;
  profile: Profile | null;
  refreshProfile: () => Promise<Profile | null>;
};

const AuthContext = createContext<AuthState | null>(null);

async function fetchProfile(supabase: SupabaseClient, userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as Profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [configured, setConfigured] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  async function refreshProfile(): Promise<Profile | null> {
    const supabase = getSupabase();
    const userId = session?.user.id;
    if (!supabase || !userId) {
      setProfile(null);
      return null;
    }
    const next = await fetchProfile(supabase, userId);
    setProfile(next);
    return next;
  }

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setConfigured(false);
      setStatus("ready");
      return;
    }

    let cancelled = false;
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setTimeout(() => {
        if (cancelled) return;
        setSession(nextSession);
        if (!nextSession) {
          setProfile(null);
          setStatus("ready");
          return;
        }
        void fetchProfile(supabase, nextSession.user.id).then((next) => {
          if (cancelled) return;
          setProfile(next);
          setStatus("ready");
        });
      }, 0);
    });

    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthState>(
    () => ({ status, configured, session, profile, refreshProfile }),
    [status, configured, session, profile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
