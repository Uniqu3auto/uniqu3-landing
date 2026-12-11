"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth";
import { NOT_AVAILABLE_BODY, NOT_AVAILABLE_TITLE } from "@/lib/copy";
import { getSupabase } from "@/lib/supabase";
import { hasAddress, type Role, type ZipStatus } from "@/lib/types";

export function SideHome({ role }: { role: Role }) {
  const router = useRouter();
  const { status, session, profile } = useAuth();
  const [area, setArea] = useState<ZipStatus | null>(null);

  useEffect(() => {
    if (status !== "ready" || !session || !profile) return;
    if (profile.role !== role) return;
    if (!hasAddress(profile)) {
      router.replace(`/login/${role}/zip`);
      return;
    }
    const supabase = getSupabase();
    if (!supabase || !profile.zip) return;
    void supabase
      .from("service_areas")
      .select("status")
      .eq("zip", profile.zip)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.status === "live" || data?.status === "expanding") setArea(data.status);
        else setArea("not_available");
      });
  }, [status, session, profile, role, router]);

  async function logout() {
    const supabase = getSupabase();
    await supabase?.auth.signOut();
    router.push("/");
  }

  if (status === "loading" || (session && !profile)) {
    return <main className={role === "customer" ? "page-customer" : "page-mechanic"}><p className="lede">Loading…</p></main>;
  }

  if (session && profile && profile.role !== role) {
    return (
      <main className={role === "customer" ? "page-customer" : "page-mechanic"}>
        <section className="auth-card">
          <h1>This is a {profile.role} account</h1>
          <p className="lede" data-testid="role-blocked">
            A {profile.role} account can&apos;t use {role} pages.
          </p>
          <a className="btn-gold" href={hasAddress(profile) ? `/${profile.role}` : `/login/${profile.role}/zip`}>
            Continue to your {profile.role} side
          </a>
        </section>
      </main>
    );
  }

  const live = area === "live";
  const signedIn = Boolean(session && profile && profile.role === role);

  return (
    <main className={role === "customer" ? "page-customer" : "page-mechanic"}>
      <section className="auth-card">
        <div className="card-top">
          <a className="card-brand notranslate" translate="no" href="/home">Uniqu3</a>
          {signedIn ? <button type="button" className="text-button" onClick={() => void logout()}>Log out</button> : null}
        </div>
        <p className="role-label">{role}</p>
        <h1>{signedIn ? `Hello${profile?.full_name ? `, ${profile.full_name}` : ""}` : "Browse UNIQU3"}</h1>
        {signedIn && profile?.zip ? <p className="zip-line">ZIP {profile.zip}</p> : null}
        {!signedIn ? (
          <>
            <p className="lede">You can look around without an account. Requesting service requires a {role} account.</p>
            <a className="btn-gold" href={`/login/${role}`}>Sign in</a>
          </>
        ) : null}
        {signedIn && area && area !== "live" ? (
          <div data-testid="availability">
            <h2>{area === "not_available" ? NOT_AVAILABLE_TITLE : "We\u2019re working toward launching in this area."}</h2>
            <p>{area === "not_available" ? NOT_AVAILABLE_BODY : "Booking stays closed until this ZIP is live."}</p>
          </div>
        ) : null}
        {signedIn && live ? <p className="lede">Service is currently available in your ZIP.</p> : null}
        <button className="btn-gold" type="button" disabled={!signedIn || !live} data-testid="book-button">
          {role === "customer" ? "Request service" : "Go on call"}
        </button>
        {signedIn ? (
          <p className="card-foot">
            <a href={`/${role}/profile`}>Profile</a>
            {profile?.is_admin ? <> · <a href="/owner/stats">Owner stats</a></> : null}
          </p>
        ) : null}
      </section>
    </main>
  );
}
