"use client";

import { useEffect, useState } from "react";

type SavedCar = {
  vin: string;
  year: string;
  make: string;
  model: string;
  trim: string;
  engine: string;
};

const KEY = "uniqu3-my-car";

export function MyCar() {
  const [car, setCar] = useState<SavedCar | null>(null);
  const [open, setOpen] = useState(false);
  const [vin, setVin] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    try {
      setCar(JSON.parse(raw) as SavedCar);
    } catch {
      window.localStorage.removeItem(KEY);
    }
  }, []);

  async function lookup(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch(`/api/vin/${encodeURIComponent(vin.trim())}`);
    const body = (await response.json()) as {
      error?: string;
      year?: string;
      make?: string;
      model?: string;
      trim?: string;
      engine?: string;
      found?: boolean;
    };
    setPending(false);
    if (!response.ok || !body.found) {
      setError(body.error || "That VIN did not return a vehicle. Check the 17 characters.");
      return;
    }
    const next: SavedCar = {
      vin: vin.trim().toUpperCase(),
      year: body.year || "",
      make: body.make || "",
      model: body.model || "",
      trim: body.trim || "",
      engine: body.engine || "",
    };
    window.localStorage.setItem(KEY, JSON.stringify(next));
    setCar(next);
    setOpen(false);
  }

  return (
    <section className="mx-5 mt-6 rounded-3xl border border-gold bg-white p-5 text-[#292b26]" data-testid="my-car">
      <p className="text-xs uppercase tracking-[0.18em] text-gold">My car</p>
      {car ? (
        <>
          <h2 className="mt-2 text-2xl font-semibold">
            {car.year} {car.make} {car.model}
          </h2>
          <p className="mt-1 text-sm text-ash">
            {[car.trim, car.engine].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-2 text-xs text-ash">{car.vin}</p>
          <button type="button" className="mt-3 text-sm font-semibold text-gold" onClick={() => setOpen(true)}>
            Change car
          </button>
        </>
      ) : (
        <>
          <h2 className="mt-2 text-2xl font-semibold">Add your car</h2>
          <p className="mt-1 text-sm text-ash">Save a vehicle with its VIN. We look it up the same way booking does.</p>
          <button type="button" className="btn-gold mt-4" onClick={() => setOpen(true)}>
            Add your car
          </button>
        </>
      )}
      {open ? (
        <form className="mt-4 space-y-3" onSubmit={lookup}>
          <label className="block text-sm font-medium text-[#292b26]">
            VIN
            <input className="field mt-1" value={vin} onChange={(event) => setVin(event.target.value)} autoComplete="off" required />
          </label>
          {error ? <p className="error-text text-sm">{error}</p> : null}
          <button className="btn-gold" disabled={pending} type="submit">
            {pending ? "Looking up…" : "Look up VIN"}
          </button>
        </form>
      ) : null}
    </section>
  );
}
