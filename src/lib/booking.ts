import { getCategory, getService } from "./catalog";
import { isValidVin, normalizeVin } from "./vin";
import { US_STATE_CODES } from "./us-states";

export const SERVICE_TYPES = [
  {
    id: "diagnostics",
    label: "Diagnostics",
    description: "Find out what is wrong.",
  },
  {
    id: "repair",
    label: "Repair or replacement",
    description: "Fix or replace a part.",
  },
  {
    id: "maintenance",
    label: "Maintenance or service",
    description: "Scheduled care, fluids, and upkeep.",
  },
  {
    id: "unsure",
    label: "Not sure – need mechanic assistance",
    description: "A mechanic should help decide.",
  },
] as const;

export type ServiceTypeId = (typeof SERVICE_TYPES)[number]["id"];

export type DraftMedia = {
  id: string;
  kind: "photo" | "video";
  name: string;
  url: string;
  sizeBytes: number | null;
};

export type BookingDraft = {
  categoryId: string | null;
  serviceIds: string[];
  serviceType: ServiceTypeId | "";
  vin: string;
  year: string;
  make: string;
  model: string;
  trim: string;
  engine: string;
  lookedUpVin: string;
  primaryConcern: string;
  requestedRepair: string;
  symptoms: string;
  whenStarted: string;
  frequency: "" | "constant" | "intermittent";
  warningLights: string;
  drivable: "" | "yes" | "no";
  problemNotes: string;
  media: DraftMedia[];
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  preferredDate: string;
  preferredTime: string;
  timing: "" | "immediate" | "scheduled";
};

export type FieldErrors = Record<string, string>;

export type ValidatedBooking = {
  categoryId: string;
  categoryName: string;
  services: { id: string; name: string; categoryId: string; categoryName: string }[];
  serviceType: ServiceTypeId;
  vin: string | null;
  year: number | null;
  make: string | null;
  model: string | null;
  trim: string | null;
  engineSize: string | null;
  primaryConcern: string;
  requestedRepair: string;
  symptoms: string;
  whenStarted: string;
  frequency: "constant" | "intermittent";
  warningLights: string | null;
  drivable: boolean;
  problemNotes: string | null;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  preferredDate: string | null;
  preferredTime: string | null;
  timing: "immediate" | "scheduled";
};

const NAME_RE = /^[\p{L}][\p{L}\p{M}'’.\- ]{0,79}$/u;

export function emptyDraft(): BookingDraft {
  return {
    categoryId: null,
    serviceIds: [],
    serviceType: "",
    vin: "",
    year: "",
    make: "",
    model: "",
    trim: "",
    engine: "",
    lookedUpVin: "",
    primaryConcern: "",
    requestedRepair: "",
    symptoms: "",
    whenStarted: "",
    frequency: "",
    warningLights: "",
    drivable: "",
    problemNotes: "",
    media: [],
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    preferredDate: "",
    preferredTime: "",
    timing: "",
  };
}

export function todayInNewYork(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function normalizeEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  if (!email || email.length > 200) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(ten)) return null;
  return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
}

export function serviceTypeLabel(id: string): string {
  return SERVICE_TYPES.find((item) => item.id === id)?.label ?? id;
}

function readString(source: Record<string, unknown>, key: string): string {
  return typeof source[key] === "string" ? source[key] : "";
}

function isServiceType(value: unknown): value is ServiceTypeId {
  return SERVICE_TYPES.some((item) => item.id === value);
}

export function coerceDraft(body: unknown): BookingDraft {
  const source = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const frequency = readString(source, "frequency");
  const drivable = readString(source, "drivable");
  const timing = readString(source, "timing");
  return {
    ...emptyDraft(),
    categoryId: typeof source.categoryId === "string" ? source.categoryId : null,
    serviceIds: Array.isArray(source.serviceIds)
      ? source.serviceIds.filter((id): id is string => typeof id === "string")
      : [],
    serviceType: isServiceType(source.serviceType) ? source.serviceType : "",
    vin: readString(source, "vin"),
    year: readString(source, "year"),
    make: readString(source, "make"),
    model: readString(source, "model"),
    trim: readString(source, "trim"),
    engine: readString(source, "engine"),
    primaryConcern: readString(source, "primaryConcern"),
    requestedRepair: readString(source, "requestedRepair"),
    symptoms: readString(source, "symptoms"),
    whenStarted: readString(source, "whenStarted"),
    frequency: frequency === "constant" || frequency === "intermittent" ? frequency : "",
    warningLights: readString(source, "warningLights"),
    drivable: drivable === "yes" || drivable === "no" ? drivable : "",
    problemNotes: readString(source, "problemNotes"),
    firstName: readString(source, "firstName"),
    lastName: readString(source, "lastName"),
    phone: readString(source, "phone"),
    email: readString(source, "email"),
    address: readString(source, "address"),
    city: readString(source, "city"),
    state: readString(source, "state"),
    zip: readString(source, "zip"),
    preferredDate: readString(source, "preferredDate"),
    preferredTime: readString(source, "preferredTime"),
    timing: timing === "immediate" || timing === "scheduled" ? timing : "",
  };
}

function parseYear(value: string): number | null {
  if (!/^\d{4}$/.test(value.trim())) return null;
  const year = Number(value);
  const max = new Date().getFullYear() + 1;
  if (year < 1950 || year > max) return null;
  return year;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function requiredBlock(errors: FieldErrors, key: string, value: string, max: number, message: string): string | null {
  const text = value.trim();
  if (!text) {
    errors[key] = message;
    return null;
  }
  if (text.length > max) {
    errors[key] = `Use ${max} characters or fewer.`;
    return null;
  }
  return text;
}

function optionalBlock(errors: FieldErrors, key: string, value: string, max: number): string | null {
  const text = value.trim();
  if (!text) return null;
  if (text.length > max) {
    errors[key] = `Use ${max} characters or fewer.`;
    return null;
  }
  return text;
}

export function validateBooking(
  draft: BookingDraft,
  now = new Date(),
): { ok: true; value: ValidatedBooking } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const category = getCategory(draft.categoryId);
  if (!category) errors.categoryId = "Choose an automotive system.";

  const services = [];
  const seen = new Set<string>();
  for (const id of draft.serviceIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const service = getService(id);
    if (!service) {
      errors.serviceIds = "Choose the service again.";
      break;
    }
    services.push({
      id: service.id,
      name: service.name,
      categoryId: service.categoryId,
      categoryName: service.categoryName,
    });
  }
  if (!draft.serviceIds.length) errors.serviceIds = "Choose at least one service.";

  if (!isServiceType(draft.serviceType)) {
    errors.serviceType = "Choose what kind of visit this is.";
  }

  const vin = normalizeVin(draft.vin);
  const vinValid = isValidVin(vin);
  let year: number | null = null;
  if (draft.year.trim()) {
    year = parseYear(draft.year);
    if (year === null) errors.year = "Enter a year from 1950 through next year.";
  }
  const make = optionalBlock(errors, "make", draft.make, 80);
  const model = optionalBlock(errors, "model", draft.model, 80);
  const trim = optionalBlock(errors, "trim", draft.trim, 80);
  const engine = optionalBlock(errors, "engine", draft.engine, 40);
  const manualComplete = year !== null && Boolean(make && model && trim && engine);
  if (!vinValid && !manualComplete) {
    errors.vehicle = "Enter a valid VIN, or complete year, make, model, trim, and engine size.";
    if (draft.vin.trim()) {
      errors.vin = "That VIN is not valid. Correct it, or clear it and complete the vehicle details.";
    }
    if (!draft.year.trim()) errors.year = "Enter the year.";
    if (!draft.make.trim()) errors.make = "Enter the make.";
    if (!draft.model.trim()) errors.model = "Enter the model.";
    if (!draft.trim.trim()) errors.trim = "Enter the trim.";
    if (!draft.engine.trim()) errors.engine = "Enter the engine size.";
  }

  const primaryConcern = requiredBlock(errors, "primaryConcern", draft.primaryConcern, 2000, "Describe the main problem.");
  const requestedRepair = requiredBlock(errors, "requestedRepair", draft.requestedRepair, 2000, "Say what you want done.");
  const symptoms = requiredBlock(errors, "symptoms", draft.symptoms, 2000, "Describe what you notice.");
  const whenStarted = requiredBlock(errors, "whenStarted", draft.whenStarted, 200, "Say when it started.");
  if (draft.frequency !== "constant" && draft.frequency !== "intermittent") {
    errors.frequency = "Choose whether it is constant or intermittent.";
  }
  if (draft.drivable !== "yes" && draft.drivable !== "no") {
    errors.drivable = "Say whether the car can be driven.";
  }
  const warningLights = optionalBlock(errors, "warningLights", draft.warningLights, 500);
  const problemNotes = optionalBlock(errors, "problemNotes", draft.problemNotes, 4000);

  const firstName = draft.firstName.trim().replace(/\s+/g, " ");
  const lastName = draft.lastName.trim().replace(/\s+/g, " ");
  if (!NAME_RE.test(firstName)) errors.firstName = "Enter a legal first name.";
  if (!NAME_RE.test(lastName)) errors.lastName = "Enter a legal last name.";
  const phone = normalizePhone(draft.phone);
  if (!phone) errors.phone = "Enter a 10-digit phone number.";
  const email = normalizeEmail(draft.email);
  if (!email) errors.email = "Enter a valid email address.";

  const address = requiredBlock(errors, "address", draft.address, 200, "Enter the street address.");
  const city = requiredBlock(errors, "city", draft.city, 80, "Enter the city.");
  const state = draft.state.trim().toUpperCase();
  if (!US_STATE_CODES.has(state)) errors.state = "Choose a state.";
  const zip = draft.zip.trim();
  if (!/^\d{5}(-\d{4})?$/.test(zip)) errors.zip = "Enter a 5-digit ZIP code.";

  if (draft.timing !== "immediate" && draft.timing !== "scheduled") {
    errors.timing = "Choose immediate help or a scheduled visit.";
  }
  const today = todayInNewYork(now);
  if (draft.preferredDate.trim()) {
    if (!validDate(draft.preferredDate)) errors.preferredDate = "Enter a real date.";
    else if (draft.preferredDate < today) errors.preferredDate = "Choose today or a later date.";
  } else if (draft.timing === "scheduled") {
    errors.preferredDate = "Choose a preferred date.";
  }
  if (draft.preferredTime.trim()) {
    if (!validTime(draft.preferredTime)) errors.preferredTime = "Enter a time.";
  } else if (draft.timing === "scheduled") {
    errors.preferredTime = "Choose a preferred time.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  if (!category || !isServiceType(draft.serviceType) || !primaryConcern || !requestedRepair || !symptoms || !whenStarted) {
    return { ok: false, errors };
  }
  if (!phone || !email || !address || !city || (draft.frequency !== "constant" && draft.frequency !== "intermittent")) {
    return { ok: false, errors };
  }
  if (draft.drivable !== "yes" && draft.drivable !== "no") return { ok: false, errors };
  if (draft.timing !== "immediate" && draft.timing !== "scheduled") return { ok: false, errors };

  return {
    ok: true,
    value: {
      categoryId: category.id,
      categoryName: category.name,
      services,
      serviceType: draft.serviceType,
      vin: vinValid ? vin : null,
      year,
      make,
      model,
      trim,
      engineSize: engine,
      primaryConcern,
      requestedRepair,
      symptoms,
      whenStarted,
      frequency: draft.frequency,
      warningLights,
      drivable: draft.drivable === "yes",
      problemNotes,
      firstName,
      lastName,
      phone,
      email,
      address,
      city,
      state,
      zip,
      preferredDate: draft.preferredDate.trim() || null,
      preferredTime: draft.preferredTime.trim() || null,
      timing: draft.timing,
    },
  };
}

const FIELD_STEPS: Record<string, number> = {
  categoryId: 1,
  serviceIds: 2,
  serviceType: 3,
  vehicle: 4,
  vin: 4,
  year: 4,
  make: 4,
  model: 4,
  trim: 4,
  engine: 4,
  primaryConcern: 5,
  requestedRepair: 5,
  symptoms: 5,
  whenStarted: 5,
  frequency: 5,
  warningLights: 5,
  drivable: 5,
  problemNotes: 5,
  media: 6,
  firstName: 7,
  lastName: 7,
  phone: 7,
  email: 7,
  address: 8,
  city: 8,
  state: 8,
  zip: 8,
  timing: 8,
  preferredDate: 8,
  preferredTime: 8,
};

export function validateStep(step: number, draft: BookingDraft, now = new Date()): FieldErrors {
  const result = validateBooking(draft, now);
  if (result.ok) return {};
  if (step >= 9) return result.errors;
  const errors: FieldErrors = {};
  for (const [key, message] of Object.entries(result.errors)) {
    if (FIELD_STEPS[key] === step) errors[key] = message;
  }
  return errors;
}

export function firstStepForErrors(errors: FieldErrors): number {
  let step = 9;
  for (const key of Object.keys(errors)) {
    const found = FIELD_STEPS[key];
    if (found) step = Math.min(step, found);
  }
  return step;
}
