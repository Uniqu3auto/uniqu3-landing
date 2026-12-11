"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { AuthCard } from "@/components/AuthCard";
import { useAuth } from "@/lib/auth";
import { MARKETING_CONSENT } from "@/lib/copy";
import { MECHANIC_SERVICES } from "@/lib/services";
import { getSupabase } from "@/lib/supabase";
import { hasAddress, type Role } from "@/lib/types";
import { stateFromZip } from "@/lib/zip-state";

export function ProfileEditor({ role }: { role: Role }) {
  const router = useRouter();
  const auth = useAuth();
  const { status, session, profile, refreshProfile } = auth;
  const [zip, setZip] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [services, setServices] = useState<string[]>([]);
  const [optIn, setOptIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (status !== "ready") return;
    if (!session) {
      router.replace(`/login/${role}`);
      return;
    }
    if (profile && profile.role !== role) return;
    if (profile && !hasAddress(profile)) router.replace(`/login/${role}/zip`);
  }, [status, session, profile, role, router]);

  useEffect(() => {
    if (!profile) return;
    setZip(profile.zip ?? "");
    setStateCode(profile.state ?? "");
    setServices(profile.services ?? []);
    setOptIn(profile.marketing_opt_in);
  }, [profile]);

  if (status === "loading" || !profile) {
    return <AuthCard role={role}><p className="lede">Loading…</p></AuthCard>;
  }

  if (profile.role !== role) {
    return (
      <AuthCard role={role}>
        <h1>This is a {profile.role} account</h1>
        <p className="lede" data-testid="role-blocked">A {profile.role} account can&apos;t use {role} pages.</p>
        <a className="btn-gold" href={`/${profile.role}/profile`}>Continue to your {profile.role} profile</a>
      </AuthCard>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const supabase = getSupabase();
    if (!supabase || !session) return;
    const fullName = String(form.get("full_name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const street = String(form.get("street") ?? "").trim();
    const apt = String(form.get("apt") ?? "").trim();
    const city = String(form.get("city") ?? "").trim();
    const state = stateCode.trim().toUpperCase();
    const yearsRaw = String(form.get("years") ?? "").trim();
    setPending(true);
    setError(null);
    setSaved(null);
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ full_name: fullName, phone })
      .eq("id", session.user.id);
    if (profileError) {
      setPending(false);
      setError(profileError.message);
      return;
    }
    if (email && email !== session.user.email) {
      const { error: emailError } = await supabase.auth.updateUser({ email });
      if (emailError) {
        setPending(false);
        setError(emailError.message);
        return;
      }
    }
    const { error: locationError } = await supabase.rpc("save_location", {
      p_zip: zip,
      p_street: street,
      p_apt: apt,
      p_city: city,
      p_state: state,
      p_opt_in: optIn,
      p_years: role === "mechanic" && yearsRaw !== "" ? Number(yearsRaw) : null,
      p_services: role === "mechanic" ? services : null,
    });
    setPending(false);
    if (locationError) {
      setError(locationError.message);
      return;
    }
    await refreshProfile();
    setSaved("Saved.");
  }

  return (
    <AuthCard role={role}>
      <div className="card-top">
        <a className="card-brand notranslate" translate="no" href={`/${role}`}>Uniqu3</a>
      </div>
      <p className="role-label">{role}</p>
      <h1>Profile</h1>
      <form onSubmit={onSubmit}>
        <label className="field">
          <span>Full name</span>
          <input name="full_name" required defaultValue={profile.full_name ?? ""} />
        </label>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" required defaultValue={profile.email ?? session?.user.email ?? ""} />
        </label>
        <label className="field">
          <span>Phone</span>
          <input name="phone" type="tel" required defaultValue={profile.phone ?? ""} />
        </label>
        <label className="field">
          <span>Street</span>
          <input name="street" required defaultValue={profile.street ?? ""} />
        </label>
        <label className="field">
          <span>Apt (optional)</span>
          <input name="apt" defaultValue={profile.apt ?? ""} />
        </label>
        <label className="field">
          <span>City</span>
          <input name="city" required defaultValue={profile.city ?? ""} />
        </label>
        <label className="field">
          <span>State</span>
          <input name="state" required maxLength={2} value={stateCode} onChange={(event) => setStateCode(event.target.value.toUpperCase())} />
        </label>
        <label className="field">
          <span>ZIP</span>
          <input
            name="zip"
            required
            inputMode="numeric"
            maxLength={5}
            value={zip}
            onChange={(event) => {
              const next = event.target.value.replace(/\D/g, "").slice(0, 5);
              setZip(next);
              const guessed = stateFromZip(next);
              if (guessed) setStateCode(guessed);
            }}
          />
        </label>
        {role === "mechanic" ? (
          <>
            <label className="field">
              <span>Years of experience</span>
              <input name="years" type="number" min={0} max={60} defaultValue={profile.years_experience ?? ""} />
            </label>
            <fieldset className="services">
              <legend>Services offered</legend>
              {MECHANIC_SERVICES.map((service) => (
                <label key={service} className="check">
                  <input
                    type="checkbox"
                    checked={services.includes(service)}
                    onChange={(event) => {
                      setServices((current) => event.target.checked
                        ? [...current, service]
                        : current.filter((item) => item !== service));
                    }}
                  />
                  <span>{service}</span>
                </label>
              ))}
            </fieldset>
          </>
        ) : null}
        <label className="check">
          <input type="checkbox" checked={optIn} onChange={(event) => setOptIn(event.target.checked)} />
          <span>{MARKETING_CONSENT}</span>
        </label>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        {saved ? <p className="form-ok" role="status">{saved}</p> : null}
        <button className="btn-gold" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </form>
    </AuthCard>
  );
}
