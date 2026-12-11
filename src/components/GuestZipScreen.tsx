"use client";

import { useEffect, useState } from "react";

import { AuthCard } from "@/components/AuthCard";
import { ComingSoonCountry, CountrySelect } from "@/components/CountrySelect";
import { countryName, guessCountry } from "@/lib/countries";
import { customerBookHref } from "@/lib/booking-access";
import { NOT_AVAILABLE_BODY, NOT_AVAILABLE_TITLE } from "@/lib/copy";
import { getSupabase } from "@/lib/supabase";
import { formatZipPlace, INVALID_ZIP_MESSAGE, lookupZip, type ZipPlace } from "@/lib/zip-lookup";
import type { ZipStatus } from "@/lib/types";

function asStatus(value: unknown): ZipStatus | null {
  return value === "live" || value === "expanding" || value === "not_available" ? value : null;
}

/**
 * ZIP check for visitors who tapped "Browse without signing in".
 * No account is needed. The ZIP is saved anonymously through
 * save_guest_zip() once supabase/migrations/*_guest_zip.sql has been run.
 * Until then it falls back to zip_is_live(), which can only say live or not.
 * Booking still needs an account.
 */
export function GuestZipScreen() {
  const [zip, setZip] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ status: ZipStatus; place: ZipPlace } | null>(null);
  const [country, setCountry] = useState("US");
  const [postal, setPostal] = useState("");
  const [countryDone, setCountryDone] = useState<string | null>(null);

  useEffect(() => {
    setCountry(guessCountry());
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[0-9]{5}$/.test(zip)) {
      setError(INVALID_ZIP_MESSAGE);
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
    const supabase = getSupabase();
    if (!supabase) {
      setPending(false);
      setError("This isn't available right now. Please try again later.");
      return;
    }
    let status: ZipStatus | null = null;
    const saved = await supabase.rpc("save_guest_zip", { p_zip: zip });
    if (!saved.error) status = asStatus(saved.data);
    if (!status) {
      const live = await supabase.rpc("zip_is_live", { p_zip: zip });
      if (live.error) {
        setPending(false);
        setError("We couldn't check that ZIP code. Please try again.");
        return;
      }
      status = live.data === true ? "live" : "not_available";
    }
    setPending(false);
    try {
      window.localStorage.setItem("uniqu3.guestZip", zip);
    } catch {
      /* ignore */
    }
    setResult({ status, place });
  }

  async function onCountrySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = postal.trim();
    if (!code) {
      setError("Please enter your postal code.");
      return;
    }
    setPending(true);
    setError(null);
    const supabase = getSupabase();
    if (supabase) {
      // Saved once supabase/migrations/*_international_interest.sql has been run.
      await supabase.rpc("save_international_interest", {
        p_country_code: country,
        p_country_name: countryName(country),
        p_postal_code: code.slice(0, 20),
        p_role: "guest",
      });
    }
    setPending(false);
    setCountryDone(countryName(country));
  }

  if (countryDone) {
    return (
      <AuthCard role="customer">
        <ComingSoonCountry country={countryDone} />
        <a className="btn-gold" href="/home">Browse services</a>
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
        ? "Booking stays closed until this ZIP is live."
        : "Create a free account to request service.";
    return (
      <AuthCard role="customer">
        <section className="result" data-testid="zip-result" data-zip-status={result.status}>
          <h1>{title}</h1>
          <p className="zip-line" data-testid="zip-place">{formatZipPlace(result.place)}</p>
          <p style={{ whiteSpace: "pre-line" }}>{body}</p>
          {result.status === "live" ? (
            <a className="btn-gold" href={customerBookHref("/book")}>Create an account to book</a>
          ) : null}
          <a className="btn-gold" href="/home">Browse services</a>
          <button type="button" className="text-button" onClick={() => setResult(null)}>
            Check another ZIP code
          </button>
        </section>
      </AuthCard>
    );
  }

  return (
    <AuthCard role="customer">
      <div className="card-top">
        <a className="card-brand notranslate" translate="no" href="/">Uniqu3</a>
        <a className="switch-role" href="/login/customer">Sign in</a>
      </div>
      <h1>Your ZIP code</h1>
      <p className="lede">Type in your ZIP code to see if UNIQU3 is in your area.</p>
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
      <form onSubmit={onSubmit} noValidate>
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
            onChange={(event) => setZip(event.target.value.replace(/\D/g, "").slice(0, 5))}
          />
        </label>
        <p className="fine-print">
          We use this only to plan service in your area. <a href="/privacy">Privacy policy</a>
        </p>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <button className="btn-gold" type="submit" disabled={pending}>
          {pending ? "Checking…" : "Continue"}
        </button>
      </form>
      )}
    </AuthCard>
  );
}
