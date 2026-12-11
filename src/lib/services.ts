export const MECHANIC_SERVICES = [
  "Brakes",
  "Batteries",
  "Diagnostics",
  "Suspension",
  "Steering",
  "Starters",
  "Alternators",
  "Cooling systems",
  "Electrical",
  "AC / Heat",
  "Engine repair",
  "Transmission",
  "Maintenance",
] as const;

export type MechanicService = (typeof MECHANIC_SERVICES)[number];
