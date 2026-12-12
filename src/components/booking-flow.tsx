"use client";

import { useCallback, useEffect, useState } from "react";

import { NOT_AVAILABLE_BODY, NOT_AVAILABLE_TITLE } from "@/lib/copy";
import { getSupabase } from "@/lib/supabase";
import {
  emptyDraft,
  firstStepForErrors,
  serviceTypeLabel,
  SERVICE_TYPES,
  validateBooking,
  validateStep,
  type BookingDraft,
  type FieldErrors,
  type ServiceTypeId,
} from "@/lib/booking";
import { CATEGORIES, getCategory, getService, searchServices } from "@/lib/catalog";
import { formatBytes } from "@/lib/format";
import { isValidVin, normalizeVin } from "@/lib/vin";
import { stateName, US_STATES } from "@/lib/us-states";

const STORAGE_KEY = "uniqu3-booking-draft";
const STEPS = ["System", "Service", "Type", "Vehicle", "Problem", "Photos", "Contact", "Visit", "Review"];

function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm">
        {label}
        {required ? <span className="text-gold"> *</span> : null}
      </span>
      {children}
      {hint && !error ? <span className="mt-2 block text-sm text-mist">{hint}</span> : null}
      {error ? (
        <span role="alert" className="error-text mt-2 block text-sm">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export function BookingFlow({
  initialCategory,
  initialService = null,
  initialConcern = "",
  initialServiceType = "",
  fresh = false,
}: {
  initialCategory: string | null;
  initialService?: string | null;
  initialConcern?: string;
  initialServiceType?: string;
  fresh?: boolean;
}) {
  const [draft, setDraft] = useState<BookingDraft>(emptyDraft());
  const [step, setStep] = useState(1);
  const [draftId, setDraftId] = useState("");
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [query, setQuery] = useState("");
  const [vinMessage, setVinMessage] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savedNote, setSavedNote] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let next = emptyDraft();
      let nextStep = 1;
      let id = crypto.randomUUID();
      try {
        const saved = fresh ? null : localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as { draft?: BookingDraft; step?: number; draftId?: string };
          if (parsed.draft && parsed.draftId) {
            next = { ...emptyDraft(), ...parsed.draft, media: parsed.draft.media ?? [] };
            nextStep = parsed.step && parsed.step >= 1 && parsed.step <= 9 ? parsed.step : 1;
            id = parsed.draftId;
          }
        } else {
          const service = initialService ? getService(initialService) : null;
          if (service) {
            next.categoryId = service.categoryId;
            next.serviceIds = [service.id];
          } else if (initialCategory && getCategory(initialCategory)) {
            next.categoryId = initialCategory;
          }
          if (initialConcern) next.primaryConcern = initialConcern;
          if (
            initialServiceType === "diagnostics" ||
            initialServiceType === "repair" ||
            initialServiceType === "maintenance" ||
            initialServiceType === "unsure"
          ) {
            next.serviceType = initialServiceType;
          }
          if (!next.categoryId) nextStep = 1;
          else if (next.serviceIds.length === 0) nextStep = 2;
          else if (!next.serviceType) nextStep = 3;
          else nextStep = 4;
        }
      } catch {
        next = emptyDraft();
      }
      // Contact details stay in the draft on this device. The account is checked when the request is submitted.
      if (cancelled) return;
      setDraft(next);
      setStep(nextStep);
      setDraftId(id);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [fresh, initialCategory, initialConcern, initialService, initialServiceType]);

  useEffect(() => {
    if (!ready || !draftId) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ draft, step, draftId }));
  }, [draft, step, draftId, ready]);

  const lookupVin = useCallback(async (vin: string) => {
    setLookingUp(true);
    setVinMessage("");
    setDraft((current) => ({ ...current, lookedUpVin: vin }));
    setVinMessage("VIN lookup is not connected yet. Type the year, make, and model.");
    setLookingUp(false);
  }, []);

  useEffect(() => {
    const vin = normalizeVin(draft.vin);
    if (!isValidVin(vin) || draft.lookedUpVin === vin) return;
    const handle = window.setTimeout(() => {
      void lookupVin(vin);
    }, 400);
    return () => window.clearTimeout(handle);
  }, [draft.vin, draft.lookedUpVin, lookupVin]);

  function update<K extends keyof BookingDraft>(key: K, value: BookingDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key as string];
      delete next.vehicle;
      return next;
    });
    setFormError("");
  }

  function toggleService(id: string) {
    setDraft((current) => ({
      ...current,
      serviceIds: current.serviceIds.includes(id)
        ? current.serviceIds.filter((serviceId) => serviceId !== id)
        : [...current.serviceIds, id],
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next.serviceIds;
      return next;
    });
    setFormError("");
  }

  async function persist(_nextStep: number, _nextDraft: BookingDraft) {
    setSavedNote("Saved on this device.");
  }

  async function continueStep() {
    const stepErrors = validateStep(step, draft);
    if (Object.keys(stepErrors).length) {
      setErrors(stepErrors);
      setFormError("Fill in the required fields on this step.");
      return;
    }
    const next = Math.min(9, step + 1);
    setErrors({});
    setFormError("");
    setStep(next);
    window.scrollTo({ top: 0 });
    await persist(next, draft);
  }

  function back() {
    setErrors({});
    setFormError("");
    setStep((current) => Math.max(1, current - 1));
    window.scrollTo({ top: 0 });
  }

  async function onFiles(list: FileList | null) {
    if (!list?.length || !draftId) return;
    const files = Array.from(list);
    if (draft.media.length + files.length > 10) {
      setErrors({ media: "You can add up to 10 photos and videos." });
      return;
    }
    setUploading(true);
    setErrors({});
    for (const file of files) {
      if (file.size > 40 * 1024 * 1024) {
        setErrors({ media: `${file.name} is larger than 40 MB.` });
        continue;
      }
      const url = URL.createObjectURL(file);
      setDraft((current) => ({
        ...current,
        media: [...current.media, {
          id: crypto.randomUUID(),
          kind: file.type.startsWith("video") ? "video" : "photo",
          name: file.name,
          url,
          sizeBytes: file.size,
        }],
      }));
    }
    setUploading(false);
  }

  async function removeMedia(id: string) {
    setDraft((current) => ({ ...current, media: current.media.filter((item) => item.id !== id) }));
  }

  async function submit() {
    const result = validateBooking(draft);
    if (!result.ok) {
      setErrors(result.errors);
      setStep(firstStepForErrors(result.errors));
      setFormError("Some required details are missing. They are marked on the step we opened.");
      return;
    }
    setSubmitting(true);
    setFormError("");
    const supabase = getSupabase();
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    if (!session || !supabase) {
      setFormError("Create a free account to book a service.");
      setSubmitting(false);
      return;
    }
    const { data: profile } = await supabase.from("profiles").select("role, zip").eq("id", session.user.id).single();
    if (profile?.role !== "customer") {
      setFormError("A mechanic account can't book a service.");
      setSubmitting(false);
      return;
    }
    const { data: area } = profile.zip
      ? await supabase.from("service_areas").select("status").eq("zip", profile.zip).maybeSingle()
      : { data: null };
    if (area?.status !== "live") {
      setFormError(`${NOT_AVAILABLE_TITLE} ${NOT_AVAILABLE_BODY}`);
      setSubmitting(false);
      return;
    }
    setFormError("Saving a booking is not connected yet.");
    setSubmitting(false);
  }

  function startOver() {
    if (!window.confirm("Start over? The answers on this device will be cleared.")) return;
    const id = crypto.randomUUID();
    const fresh = emptyDraft();
    if (initialCategory && getCategory(initialCategory)) fresh.categoryId = initialCategory;
    localStorage.removeItem(STORAGE_KEY);
    setDraftId(id);
    setDraft(fresh);
    setStep(fresh.categoryId ? 2 : 1);
    setErrors({});
    setFormError("");
    setSavedNote("");
  }

  if (!ready) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <p className="glass rounded-3xl p-8 text-mist">Loading your request…</p>
      </main>
    );
  }

  const category = getCategory(draft.categoryId);
  const results = query.trim() ? searchServices(query) : category?.services ?? [];
  const years: string[] = [];
  for (let year = new Date().getFullYear() + 1; year >= 1950; year -= 1) years.push(String(year));
  if (draft.year && !years.includes(draft.year)) years.unshift(draft.year);
  const vinValid = isValidVin(normalizeVin(draft.vin));

  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-gold">Booking</p>
          <h1 className="mt-2 text-3xl font-semibold">Book a mechanic</h1>
        </div>
        <button type="button" onClick={startOver} className="text-sm text-mist">
          Start over
        </button>
      </div>
      <p className="text-sm text-mist">
        Step {step} of 9 · {STEPS[step - 1]}. Fields marked with * are required.
      </p>
      <ol className="mt-4 grid grid-cols-9 gap-1" aria-label="Booking progress">
        {STEPS.map((label, index) => (
          <li key={label}>
            <span className={`block h-2.5 rounded-full ${index < step ? "bg-gold shadow-[0_0_12px_rgba(216,173,67,0.85)]" : "bg-black/10"}`} />
            <span className="mt-2 hidden text-[10px] uppercase tracking-wide text-mist sm:block">{label}</span>
          </li>
        ))}
      </ol>

      <form
        className="mt-8 space-y-5"
        data-testid={`booking-step-${step}`}
        onSubmit={(event) => {
          event.preventDefault();
          if (step < 9) void continueStep();
          else void submit();
        }}
      >
        {step === 1 ? (
          <fieldset>
            <legend className="text-2xl font-semibold">Select the automotive system</legend>
            <div className="mt-5 grid gap-3">
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="choice"
                  aria-pressed={draft.categoryId === item.id}
                  data-testid={`category-${item.id}`}
                  onClick={() => update("categoryId", item.id)}
                >
                  <span className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gold/20 text-gold" aria-hidden>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                        {item.id.includes("brake") ? <circle cx="12" cy="12" r="6" /> : null}
                        {item.id.includes("exhaust") ? <path d="M4 16c4-8 12-8 16 0" /> : null}
                        {item.id.includes("engine") ? <path d="M6 14V8h3l2-2h2l2 2h3v6H6z" /> : null}
                        {item.id.includes("transmission") ? <path d="M4 12h16M8 8v8M16 8v8" /> : null}
                        {item.id.includes("fluid") ? <path d="M12 4c2 4 4 6 4 9a4 4 0 1 1-8 0c0-3 2-5 4-9z" /> : null}
                        {item.id.includes("diagnostic") ? <path d="M5 15h4l2-6 2 8 2-4h4" /> : null}
                        {item.id.includes("inspection") ? <path d="M8 5h8v4H8zM6 11h12v8H6z" /> : null}
                        {item.id.includes("electrical") ? <path d="M13 3 6 14h6l-1 7 8-12h-6z" /> : null}
                        {item.id.includes("tire") ? <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /></> : null}
                        {item.id.includes("hvac") ? <path d="M12 4v16M6 8l12 8M6 16 18 8" /> : null}
                        {item.id.includes("fuel") ? <path d="M9 4h4v10a2 2 0 1 1-4 0zM15 8h2v6" /> : null}
                        {item.id.includes("maintenance") ? <path d="M14 6 18 10 9 19H5v-4z" /> : null}
                        {item.id.includes("other") || item.id.includes("tint") || item.id.includes("body") || item.id.includes("paint") || item.id.includes("detailing") ? <path d="M5 7h14v10H5z" /> : null}
                      </svg>
                    </span>
                    <span>
                      <span className="block font-semibold">{item.name}</span>
                      <span className="mt-1 block text-sm text-mist">{item.services.length} services</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
            {errors.categoryId ? <p className="error-text mt-3 text-sm">{errors.categoryId}</p> : null}
          </fieldset>
        ) : null}

        {step === 2 ? (
          <fieldset>
            <legend className="text-2xl font-semibold">Select the service</legend>
            <p className="mt-2 text-sm text-mist">You can choose more than one. Search looks through every service.</p>
            <input
              className="field mt-4"
              placeholder="Search all services"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
              aria-label="Search all services"
            />
            {draft.serviceIds.length ? (
              <p className="mt-3 text-sm text-gold">{draft.serviceIds.length} selected</p>
            ) : null}
            <div className="mt-4 max-h-[28rem] space-y-2 overflow-auto pr-1">
              {results.slice(0, 80).map((service) => (
                <button
                  key={service.id}
                  type="button"
                  className="choice"
                  aria-pressed={draft.serviceIds.includes(service.id)}
                  onClick={() => toggleService(service.id)}
                >
                  <span className="block">{service.name}</span>
                  {query.trim() ? <span className="mt-1 block text-xs text-mist">{service.categoryName}</span> : null}
                </button>
              ))}
            </div>
            {query.trim() && results.length > 80 ? (
              <p className="mt-2 text-sm text-mist">Keep typing to narrow the list.</p>
            ) : null}
            {errors.serviceIds ? <p className="error-text mt-3 text-sm">{errors.serviceIds}</p> : null}
          </fieldset>
        ) : null}

        {step === 3 ? (
          <fieldset>
            <legend className="text-2xl font-semibold">What kind of visit is this?</legend>
            <div className="mt-5 grid gap-3">
              {SERVICE_TYPES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="choice"
                  aria-pressed={draft.serviceType === item.id}
                  onClick={() => update("serviceType", item.id as ServiceTypeId)}
                >
                  <span className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gold/20 text-lg text-gold" aria-hidden>
                      {item.id === "diagnostics" ? "◎" : item.id === "repair" ? "✎" : item.id === "maintenance" ? "✦" : "?"}
                    </span>
                    <span>
                      <span className="block font-semibold">{item.label}</span>
                      <span className="mt-1 block text-sm text-mist">{item.description}</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
            {errors.serviceType ? <p className="error-text mt-3 text-sm">{errors.serviceType}</p> : null}
          </fieldset>
        ) : null}

        {step === 4 ? (
          <fieldset className="space-y-4">
            <legend className="text-2xl font-semibold">Vehicle</legend>
            <p className="text-sm text-mist">
              Enter a valid 17-character VIN, or fill in year, make, model, trim, and engine size.
            </p>
            <Field label="VIN" error={errors.vin} hint="Vehicle details come from the free NHTSA database. Please review them.">
              <input
                className="field"
                value={draft.vin}
                maxLength={17}
                autoComplete="off"
                onChange={(event) =>
                  update("vin", event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 17))
                }
              />
            </Field>
            <button
              type="button"
              className="btn-ghost"
              disabled={lookingUp}
              onClick={() => {
                const vin = normalizeVin(draft.vin);
                if (!isValidVin(vin)) {
                  setErrors((current) => ({
                    ...current,
                    vin: "Enter a valid 17-character VIN, or fill in the vehicle below.",
                  }));
                  return;
                }
                void lookupVin(vin);
              }}
            >
              {lookingUp ? "Looking up…" : "Look up VIN"}
            </button>
            {vinMessage ? <p className="text-sm text-mist">{vinMessage}</p> : null}
            {errors.vehicle ? <p className="error-text text-sm">{errors.vehicle}</p> : null}
            <Field label="Year" required={!vinValid} error={errors.year}>
              <select className="select" value={draft.year} onChange={(event) => update("year", event.target.value)}>
                <option value="">Select a year</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Make" required={!vinValid} error={errors.make}>
              <input className="field" value={draft.make} onChange={(event) => update("make", event.target.value)} />
            </Field>
            <Field label="Model" required={!vinValid} error={errors.model}>
              <input className="field" value={draft.model} onChange={(event) => update("model", event.target.value)} />
            </Field>
            <Field label="Trim" required={!vinValid} error={errors.trim}>
              <input className="field" value={draft.trim} onChange={(event) => update("trim", event.target.value)} />
            </Field>
            <Field label="Engine size" required={!vinValid} error={errors.engine} hint="For example, 3.0L V6">
              <input className="field" value={draft.engine} onChange={(event) => update("engine", event.target.value)} />
            </Field>
          </fieldset>
        ) : null}

        {step === 5 ? (
          <fieldset className="space-y-4">
            <legend className="text-2xl font-semibold">The problem</legend>
            <Field label="What is the main problem?" required error={errors.primaryConcern}>
              <textarea className="textarea" value={draft.primaryConcern} onChange={(event) => update("primaryConcern", event.target.value)} />
            </Field>
            <Field label="What do you want done?" required error={errors.requestedRepair}>
              <textarea className="textarea" value={draft.requestedRepair} onChange={(event) => update("requestedRepair", event.target.value)} />
            </Field>
            <Field label="What do you notice?" required error={errors.symptoms}>
              <textarea className="textarea" value={draft.symptoms} onChange={(event) => update("symptoms", event.target.value)} />
            </Field>
            <Field label="When did it start?" required error={errors.whenStarted}>
              <input className="field" value={draft.whenStarted} onChange={(event) => update("whenStarted", event.target.value)} />
            </Field>
            <div>
              <p className="mb-2 text-sm">Does it happen all the time? <span className="text-gold">*</span></p>
              <div className="grid gap-3 sm:grid-cols-2">
                {([
                  ["constant", "Constant", "It happens all the time"],
                  ["intermittent", "Intermittent", "It comes and goes"],
                ] as const).map(([value, label, text]) => (
                  <button key={value} type="button" className="choice" aria-pressed={draft.frequency === value} onClick={() => update("frequency", value)}>
                    <span className="block font-semibold">{label}</span>
                    <span className="mt-1 block text-sm text-mist">{text}</span>
                  </button>
                ))}
              </div>
              {errors.frequency ? <p className="error-text mt-2 text-sm">{errors.frequency}</p> : null}
            </div>
            <Field label="Warning lights or messages" error={errors.warningLights} hint="Optional. For example: check engine, ABS, or none.">
              <input className="field" value={draft.warningLights} onChange={(event) => update("warningLights", event.target.value)} />
            </Field>
            <div>
              <p className="mb-2 text-sm">Can the car be driven? <span className="text-gold">*</span></p>
              <div className="grid gap-3 sm:grid-cols-2">
                {([
                  ["yes", "Yes, it can be driven"],
                  ["no", "No, it should not be driven"],
                ] as const).map(([value, label]) => (
                  <button key={value} type="button" className="choice" aria-pressed={draft.drivable === value} onClick={() => update("drivable", value)}>
                    {label}
                  </button>
                ))}
              </div>
              {errors.drivable ? <p className="error-text mt-2 text-sm">{errors.drivable}</p> : null}
            </div>
            <Field label="Anything else we should know?" error={errors.problemNotes}>
              <textarea className="textarea" value={draft.problemNotes} onChange={(event) => update("problemNotes", event.target.value)} />
            </Field>
          </fieldset>
        ) : null}

        {step === 6 ? (
          <fieldset>
            <legend className="text-2xl font-semibold">Photos and videos</legend>
            <p className="mt-2 text-sm text-mist">Optional, and they help a mechanic see the problem. Up to 10 files, 40 MB each.</p>
            <label
              className="mt-5 block cursor-pointer rounded-3xl border border-dashed border-gold/50 bg-white/[0.03] p-8 text-center"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                void onFiles(event.dataTransfer.files);
              }}
            >
              <span className="font-semibold">Add photos or videos</span>
              <input
                className="sr-only"
                type="file"
                accept="image/*,video/*"
                multiple
                data-testid="upload-input"
                onChange={(event) => {
                  void onFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            {uploading ? <p className="mt-3 text-sm text-mist">Uploading…</p> : null}
            {errors.media ? <p className="error-text mt-3 text-sm">{errors.media}</p> : null}
            <ul className="mt-4 space-y-3">
              {draft.media.map((item) => (
                <li key={item.id} className="glass flex items-center gap-3 rounded-2xl p-3" data-testid={`upload-${item.kind}`}>
                  {item.kind === "photo" ? (
                    <img src={item.url} alt="" className="h-16 w-16 rounded-xl object-cover" />
                  ) : (
                    <span className="grid h-16 w-16 place-items-center rounded-xl bg-black/30 text-xs text-gold">Video</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{item.name}</p>
                    <p className="text-xs uppercase tracking-wide text-mist">
                      {item.kind}
                      {item.sizeBytes ? ` · ${formatBytes(item.sizeBytes)}` : ""}
                    </p>
                  </div>
                  <button type="button" className="text-sm text-gold" onClick={() => void removeMedia(item.id)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
        ) : null}

        {step === 7 ? (
          <fieldset className="space-y-4">
            <legend className="text-2xl font-semibold">Your name and contact</legend>
            <Field label="Legal first name" required error={errors.firstName}>
              <input className="field" autoComplete="given-name" value={draft.firstName} onChange={(event) => update("firstName", event.target.value)} />
            </Field>
            <Field label="Legal last name" required error={errors.lastName}>
              <input className="field" autoComplete="family-name" value={draft.lastName} onChange={(event) => update("lastName", event.target.value)} />
            </Field>
            <Field label="Phone" required error={errors.phone}>
              <input className="field" type="tel" autoComplete="tel" value={draft.phone} onChange={(event) => update("phone", event.target.value)} />
            </Field>
            <Field label="Email" required error={errors.email}>
              <input className="field" type="email" autoComplete="email" value={draft.email} onChange={(event) => update("email", event.target.value)} />
            </Field>
          </fieldset>
        ) : null}

        {step === 8 ? (
          <fieldset className="space-y-4">
            <legend className="text-2xl font-semibold">Where and when</legend>
            <Field label="Street address" required error={errors.address}>
              <input className="field" autoComplete="street-address" value={draft.address} onChange={(event) => update("address", event.target.value)} />
            </Field>
            <Field label="City" required error={errors.city}>
              <input className="field" autoComplete="address-level2" value={draft.city} onChange={(event) => update("city", event.target.value)} />
            </Field>
            <Field label="State" required error={errors.state}>
              <select className="select" autoComplete="address-level1" value={draft.state} onChange={(event) => update("state", event.target.value)}>
                <option value="">Select a state</option>
                {US_STATES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="ZIP code" required error={errors.zip}>
              <input className="field" autoComplete="postal-code" inputMode="numeric" value={draft.zip} onChange={(event) => update("zip", event.target.value)} />
            </Field>
            <div>
              <p className="mb-2 text-sm">When do you need help? <span className="text-gold">*</span></p>
              <div className="grid gap-3">
                {([
                  ["immediate", "I need help as soon as possible"],
                  ["scheduled", "I want to schedule a visit"],
                ] as const).map(([value, label]) => (
                  <button key={value} type="button" className="choice" aria-pressed={draft.timing === value} onClick={() => update("timing", value)}>
                    {label}
                  </button>
                ))}
              </div>
              {errors.timing ? <p className="error-text mt-2 text-sm">{errors.timing}</p> : null}
            </div>
            <Field
              label="Preferred date"
              required={draft.timing === "scheduled"}
              error={errors.preferredDate}
              hint={draft.timing === "immediate" ? "Optional if you need someone now." : undefined}
            >
              <input className="field" type="date" value={draft.preferredDate} onChange={(event) => update("preferredDate", event.target.value)} />
            </Field>
            <Field
              label="Preferred time"
              required={draft.timing === "scheduled"}
              error={errors.preferredTime}
              hint={draft.timing === "immediate" ? "Optional if you need someone now." : undefined}
            >
              <input className="field" type="time" value={draft.preferredTime} onChange={(event) => update("preferredTime", event.target.value)} />
            </Field>
          </fieldset>
        ) : null}

        {step === 9 ? (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold">Review and send</h2>
            <ReviewBlock title="Service" onEdit={() => setStep(1)}>
              <p className="text-cream">{category?.name}</p>
              <ul className="mt-2 list-disc pl-5">
                {draft.serviceIds.map((id) => (
                  <li key={id}>{getService(id)?.name}</li>
                ))}
              </ul>
              <button type="button" className="mt-2 text-sm text-gold" onClick={() => setStep(3)}>
                Edit visit type
              </button>
              <p>{serviceTypeLabel(draft.serviceType)}</p>
            </ReviewBlock>
            <ReviewBlock title="Vehicle" onEdit={() => setStep(4)}>
              <p className="text-cream">
                {[draft.year, draft.make, draft.model, draft.trim, draft.engine].filter(Boolean).join(" ") || "Details from the VIN"}
              </p>
              {vinValid ? <p>VIN {normalizeVin(draft.vin)}</p> : null}
              {draft.vin && !vinValid ? (
                <p>The VIN will not be saved because it is not valid. The typed vehicle details will be used.</p>
              ) : null}
            </ReviewBlock>
            <ReviewBlock title="Problem" onEdit={() => setStep(5)}>
              <p className="text-cream">{draft.primaryConcern}</p>
              <p>{draft.requestedRepair}</p>
              <p>{draft.symptoms}</p>
              <p>Started: {draft.whenStarted}</p>
              <p>{draft.frequency === "constant" ? "Constant" : "Intermittent"}</p>
              <p>{draft.drivable === "yes" ? "Drivable" : "Not drivable"}</p>
              {draft.warningLights ? <p>Lights: {draft.warningLights}</p> : null}
              {draft.problemNotes ? <p>{draft.problemNotes}</p> : null}
            </ReviewBlock>
            <ReviewBlock title="Photos and videos" onEdit={() => setStep(6)}>
              {draft.media.length === 0 ? <p>None added.</p> : null}
              <ul className="space-y-1">
                {draft.media.map((item) => (
                  <li key={item.id} className="text-cream">
                    {item.kind === "photo" ? "Photo" : "Video"} · {item.name}
                  </li>
                ))}
              </ul>
            </ReviewBlock>
            <ReviewBlock title="Contact" onEdit={() => setStep(7)}>
              <p className="text-cream">
                {draft.firstName} {draft.lastName}
              </p>
              <p>{draft.phone}</p>
              <p>{draft.email}</p>
            </ReviewBlock>
            <ReviewBlock title="Location and time" onEdit={() => setStep(8)}>
              <p className="text-cream">
                {draft.address}, {draft.city}, {stateName(draft.state)} {draft.zip}
              </p>
              <p>{draft.timing === "immediate" ? "As soon as possible" : "Scheduled"}</p>
              {draft.preferredDate ? <p>{draft.preferredDate}</p> : null}
              {draft.preferredTime ? <p>{draft.preferredTime}</p> : null}
            </ReviewBlock>
            <p className="text-sm text-mist">
              By submitting, you agree that UNIQU3 APP LLC (Virginia) will store this request so it can be matched later. No payment is taken on this screen.
            </p>
          </div>
        ) : null}

        {formError ? (
          <p role="alert" className="error-text text-sm">
            {formError}
          </p>
        ) : null}
        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
          {step > 1 ? (
            <button type="button" className="btn-ghost" onClick={back}>
              Back
            </button>
          ) : (
            <span />
          )}
          <button className="btn-gold sm:min-w-52" disabled={submitting || uploading} data-testid="booking-continue">
            {submitting ? "Sending…" : step === 9 ? "Submit request" : "Save & continue"}
          </button>
        </div>
        {savedNote ? <p className="text-sm text-mist">{savedNote}</p> : null}
      </form>
    </main>
  );
}

function ReviewBlock({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="glass rounded-3xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <button type="button" className="text-sm text-gold" onClick={onEdit}>
          Edit
        </button>
      </div>
      <div className="mt-3 space-y-1 text-sm leading-relaxed text-mist">{children}</div>
    </section>
  );
}
