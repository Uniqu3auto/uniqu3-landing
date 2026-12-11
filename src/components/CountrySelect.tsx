"use client";

import { countryList } from "@/lib/countries";

export function CountrySelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (code: string) => void;
}) {
  return (
    <label className="field country-field">
      <span>Country</span>
      <select
        name="country"
        autoComplete="country"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-testid="country-select"
      >
        {countryList().map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ComingSoonCountry({ country }: { country: string }) {
  return (
    <section className="result" data-testid="country-result">
      <h1>Coming soon to {country}!</h1>
      <p>
        We&apos;re working on bringing the Uniqu3 network to your country. Your interest is saved and
        we&apos;ll keep you updated.
      </p>
    </section>
  );
}
