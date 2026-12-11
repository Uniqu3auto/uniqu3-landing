"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { AuthCard } from "@/components/AuthCard";
import { useAuth } from "@/lib/auth";
import { NOT_AVAILABLE_BODY, NOT_AVAILABLE_TITLE } from "@/lib/copy";
import { getSupabase } from "@/lib/supabase";
import { hasAddress, type Role, type ZipStatus } from "@/lib/types";

export function BookPage({ role }: { role: Role }) {
  const router = useRouter();
  const { status, session, profile } = useAuth();
  const [area, setArea] = useState<ZipStatus>("not_available");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "ready") return;
    if (!session) {
      router.replace(`/login/${role}`);
      return;
    }
    if (!profile || profile.role !== role) return;
    if (!hasAddress(profile)) {
      router.replace(`/login/${role}/zip`);
      return;
    }
    const supabase = getSupabase();
    if (!supabase || !profile.zip) return;
    void supabase.from("service_areas").select("status").eq("zip", profile.zip).maybeSingle().then(({ data }) => {
      if (data?.status === "live" || data?.status === "expanding") setArea(data.status);
      else setArea("not_available");
    });
  }, [status, session, profile, role, router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase || !session || !profile?.zip) return;
    const note = String(new FormData(event.currentTarget).get("note") ?? "");
    const { error } = await supabase.from("bookings").insert({
      customer_id: session.user.id,
      zip: profile.zip,
      note,
    });
    setMessage(error ? error.message : "Request saved.");
  }

  if (profile && profile.role !== role) {
    return (
      <AuthCard role={role}>
        <h1>This is a {profile.role} account</h1>
        <p className="lede" data-testid="role-blocked">A {profile.role} account can&apos;t use {role} pages.</p>
        <a className="btn-gold" href={`/${profile.role}`}>Continue to your {profile.role} side</a>
      </AuthCard>
    );
  }

  const blocked = role !== "customer" || area !== "live";

  return (
    <AuthCard role={role}>
      <a className="card-brand notranslate" translate="no" href={`/${role}`}>Uniqu3</a>
      <h1>{role === "customer" ? "Request service" : "Go on call"}</h1>
      {blocked ? (
        <div data-testid="availability">
          <h2>{area === "expanding" ? "We\u2019re working toward launching in this area." : NOT_AVAILABLE_TITLE}</h2>
          {profile?.zip ? <p className="zip-line">ZIP {profile.zip}</p> : null}
          <p>{area === "expanding" ? "Booking stays closed until this ZIP is live." : NOT_AVAILABLE_BODY}</p>
          <button className="btn-gold" type="button" disabled data-testid="book-button">
            {role === "customer" ? "Request service" : "Go on call"}
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <label className="field">
            <span>What do you need?</span>
            <input name="note" required />
          </label>
          {message ? <p className="lede" role="status">{message}</p> : null}
          <button className="btn-gold" type="submit">Request service</button>
        </form>
      )}
    </AuthCard>
  );
}
