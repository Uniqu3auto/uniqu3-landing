"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { AuthCard, CardHeader } from "@/components/AuthCard";
import { ComingSoonCountry, CountrySelect } from "@/components/CountrySelect";
import { countryName, guessCountry } from "@/lib/countries";
import { useAuth } from "@/lib/auth";
import { MARKETING_CONSENT, NOT_AVAILABLE_BODY, NOT_AVAILABLE_TITLE } from "@/lib/copy";
import { MECHANIC_SERVICES } from "@/lib/services";
import { getSupabase } from "@/lib/supabase";
import type { Role, ZipStatus } from "@/lib/types";
import { stateFromZip } from "@/lib/zip-state";
import { formatZipPlace, INVALID_ZIP_MESSAGE, lookupZip, type ZipPlace } from "@/lib/zip-lookup";

export function ZipScreen({ role }: { role: Role }) {
  const router = useRouter();
  const { status, configured, session, profile } = useAuth();
  const [zip, setZip] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [services, setServices] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ status: ZipStatus; place: ZipPlace } | null>(null);
  const [country, setCountry] = useState("US");
  const [postal, setPostal] = useState("");
  const [countryDone, setCountryDone] = useState<string | null>(null);

  useEffect(() => {
    setCountry(guessCountry());
  }, []);

  useEffect(() => {
    if (status !== "ready") return;
    if (!session) router.replace(`/login/${role}`);
  }, [status, session, role, router]);

  useEffect(() => {
    if (!profile || profile.role !== role) return;
    setZip(profile.zip ?? "");
    setStateCode(profile.state ?? "");
    setServices(profile.services ?? []);
  }, [profile, role]);

  if (status === "loading") {
    return (
      <AuthCard role={role}>
        <p className="lede">Loading…</p>
      </AuthCard>
    );
  }

  if (session && profile && profile.role !== role) {
    return (
      <AuthCard role={role}>
        <h1>This is a {profile.role} account</h1>
        <p className="lede" data-testid="role-blocked">
          A {profile.role} account can&apos;t use {role} pages.
        </p>
        <a className="btn-gold" href={`/login/${profile.role}/zip`}>
          Continue to your {profile.role} side
        </a>
      </AuthCard>
    );
  }

  async function onCountrySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = postal.trim();
    if (!code) {
      setError("Please enter your postal code.");
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setError("Account service isn't configured for this build.");
      return;
    }
    setPending(true);
    setError(null);
    // Saved once supabase/migrations/*_international_interest.sql has been run.
    const { error: saveError } = await supabase.rpc("save_international_interest", {
      p_country_code: country,
      p_country_name: countryName(country),
      p_postal_code: code.slice(0, 20),
      p_role: role,
    });
    setPending(false);
    if (saveError && saveError.code !== "PGRST202") {
      setError(saveError.message);
      return;
    }
    setCountryDone(countryName(country));
  }

  if (countryDone) {
    return (
      <AuthCard role={role}>
        <ComingSoonCountry country={countryDone} />
        <a className="btn-gold" href={`/${role}`}>Continue</a>
      </AuthCard>
    );
  }

  if (result) {
    const title = result.status === "live"
      ? "Service is available in your area."
      : result.status === "expanding"
        ? "We\u2019re working toward launching in this area."
        : NOT_AVAILABLE_TITLE;
    const body = result.status === "not_available"
      ? NOT_AVAILABLE_BODY
      : result.status === "expanding"
        ? "Your account is registered. Booking stays closed until this ZIP is live."
        : "You can request service from your home screen.";
    return (
      <AuthCard role={role}>
        <section className="result" data-testid="zip-result">
          <h1>{title}</h1>
          <p className="zip-line" data-testid="zip-place">{formatZipPlace(result.place)}</p>
          <p>{body}</p>
          <a className="btn-gold" href={`/${role}`}>Continue</a>
        </section>
      </AuthCard>
    );
  }

  function onZip(value: string) {
    const next = value.replace(/\D/g, "").slice(0, 5);
    setZip(next);
    if (next.length === 5) {
      const guessed = stateFromZip(next);
      if (guessed) setStateCode(guessed);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const street = String(form.get("street") ?? "").trim();
    const apt = String(form.get("apt") ?? "").trim();
    const city = String(form.get("city") ?? "").trim();
    const state = String(form.get("state") ?? "").trim().toUpperCase();
    const optIn = form.get("opt_in") === "on";
    const yearsRaw = String(form.get("years") ?? "").trim();
    const years = yearsRaw === "" ? null : Number(yearsRaw);
    const supabase = getSupabase();
    if (!supabase) {
      setError("Account service isn't configured for this build.");
      return;
    }
    setPending(true);
    setError(null);
    const place = await lookupZip(zip);
    if (!place) {
      setPending(false);
      setError(INVALID_ZIP_MESSAGE);
      return;
    }
    const { data, error: saveError } = await supabase.rpc("save_location", {
      p_zip: zip,
      p_street: street,
      p_apt: apt,
      p_city: city,
      p_state: state,
      p_opt_in: optIn,
      p_years: role === "mechanic" ? years : null,
      p_services: role === "mechanic" ? services : null,
    });
    setPending(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    const next = data === "live" || data === "expanding" || data === "not_available" ? data : "not_available";
    setResult({ status: next, place });
  }

  return (
    <AuthCard role={role}>
      <CardHeader role={role} />
      <button
        type="button"
        className="text-button"
        onClick={async () => {
          await getSupabase()?.auth.signOut();
          router.push(`/login/${role}`);
        }}
      >
        Log out
      </button>
      <p className="role-label">{role}</p>
      <h1>Your ZIP code</h1>
      {!configured ? <p className="form-error">Account service isn&apos;t configured for this build.</p> : null}
      <CountrySelect
        value={country}
        onChange={(code) => {
          setCountry(code);
          setError(null);
        }}
      />
      {country !== "US" ? (
        <form onSubmit={onCountrySubmit} noValidate>
          <label className="field">
            <span>Postal code</span>
            <input
              name="postal"
              autoComplete="postal-code"
              maxLength={20}
              value={postal}
              onChange={(event) => setPostal(event.target.value)}
            />
          </label>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="btn-gold" type="submit" disabled={pending}>
            {pending ? "Saving…" : "Continue"}
          </button>
        </form>
      ) : (
      <form onSubmit={onSubmit}>
        <label className="field">
          <span>ZIP code</span>
          <input
            name="zip"
            inputMode="numeric"
            autoComplete="postal-code"
            required
            minLength={5}
            maxLength={5}
            pattern="[0-9]{5}"
            value={zip}
            onChange={(event) => onZip(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Street</span>
          <input name="street" autoComplete="address-line1" required minLength={2} defaultValue={profile?.street ?? ""} />
        </label>
        <label className="field">
          <span>Apt (optional)</span>
          <input name="apt" autoComplete="address-line2" defaultValue={profile?.apt ?? ""} />
        </label>
        <label className="field">
          <span>City</span>
          <input name="city" autoComplete="address-level2" required minLength={2} defaultValue={profile?.city ?? ""} />
        </label>
        <label className="field">
          <span>State</span>
          <input
            name="state"
            autoComplete="address-level1"
            required
            minLength={2}
            maxLength={2}
            value={stateCode}
            onChange={(event) => setStateCode(event.target.value.toUpperCase())}
          />
        </label>
        {role === "mechanic" ? (
          <>
            <label className="field">
              <span>Years of experience</span>
              <input name="years" type="number" min={0} max={60} inputMode="numeric" defaultValue={profile?.years_experience ?? ""} />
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
          <input name="opt_in" type="checkbox" />
          <span>{MARKETING_CONSENT}</span>
        </label>
        <p className="fine-print">
          We use this only to plan service in your area. <a href="/privacy">Privacy policy</a>
        </p>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <button className="btn-gold" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Continue"}
        </button>
      </form>
      )}
    </AuthCard>
  );
}
