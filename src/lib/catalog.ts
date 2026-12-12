import rawServices from "../../data/services.json";
import { stockImage } from "./stock-images";

export type ServiceItem = {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
};

export type Category = {
  id: string;
  name: string;
  summary: string;
  image: { src: string; alt: string } | null;
  services: ServiceItem[];
};

const SUMMARIES: Record<string, string> = {
  "braking-steering-suspension": "Brakes, steering, and the parts that keep a car stable.",
  "exhaust-emissions": "Exhaust parts, sensors, and emissions systems.",
  "engine-mechanical": "Engine diagnosis, repairs, and cooling.",
  "transmission-drivetrain": "Transmissions, axles, and drivetrain work.",
  "fluid-leaks": "Leaks, hoses, and fluid service.",
  "advanced-diagnostics": "Computer, electrical, and deeper diagnosis.",
  "pre-purchase-inspections": "A look at a vehicle before you buy it.",
  "electrical-starting-charging": "Battery, starting, charging, and electrical repairs.",
  "tires-wheels-bearings": "Tires, wheels, and the bearings they ride on.",
  "hvac-climate": "Air conditioning and heat.",
  "fuel-ignition": "Fuel delivery and ignition.",
  "preventive-maintenance": "Oil, filters, fluids, and scheduled care.",
  "other-services": "Installations and other work that does not fit above.",
  "mobile-tint": "Window film, done where the car is parked.",
  "mobile-body": "Dents, scratches, and bumpers.",
  "mobile-paint": "Touch-up and panel paint at the car.",
  "mobile-tires": "Tires, flats, and sensors at the car.",
  "mobile-detailing": "Interior and exterior detailing, done where your car is parked.",
};

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function imageFor(categoryId: string): { src: string; alt: string } | null {
  return stockImage(categoryId);
}

export const CATEGORIES: Category[] = rawServices.map((category) => ({
  id: category.id,
  name: category.name,
  summary: SUMMARIES[category.id] ?? "",
  image: imageFor(category.id),
  services: category.services.map((name) => ({
    id: `${category.id}__${slug(name)}`,
    name,
    categoryId: category.id,
    categoryName: category.name,
  })),
}));

export const ALL_SERVICES: ServiceItem[] = CATEGORIES.flatMap((category) => category.services);

export function getCategory(id: string | null | undefined): Category | null {
  if (!id) return null;
  return CATEGORIES.find((category) => category.id === id) ?? null;
}

export function getService(id: string): ServiceItem | null {
  return ALL_SERVICES.find((service) => service.id === id) ?? null;
}

export function searchServices(query: string): ServiceItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return ALL_SERVICES.filter(
    (service) =>
      service.name.toLowerCase().includes(needle) ||
      service.categoryName.toLowerCase().includes(needle),
  );
}
