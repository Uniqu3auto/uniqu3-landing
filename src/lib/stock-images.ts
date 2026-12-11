export type StockImage = { src: string; alt: string };

export const STOCK: Record<string, StockImage> = {
  "braking-steering-suspension": {
    src: "/images/stock/brakes.jpg",
    alt: "A car axle and suspension",
  },
  "exhaust-emissions": {
    src: "/images/stock/exhaust.jpg",
    alt: "A car exhaust and muffler under the rear bumper",
  },
  "engine-mechanical": {
    src: "/images/stock/engine.jpg",
    alt: "An open car engine bay",
  },
  "transmission-drivetrain": {
    src: "/images/stock/drivetrain.jpg",
    alt: "A car axle and suspension",
  },
  "fluid-leaks": {
    src: "/images/stock/fluids.jpg",
    alt: "An engine oil dipstick",
  },
  "advanced-diagnostics": {
    src: "/images/stock/diagnostics.jpg",
    alt: "A spark plug",
  },
  "pre-purchase-inspections": {
    src: "/images/stock/inspection.jpg",
    alt: "A car windshield and wiper",
  },
  "electrical-starting-charging": {
    src: "/images/stock/battery.jpg",
    alt: "A car battery in an engine bay",
  },
  "tires-wheels-bearings": {
    src: "/images/stock/tires.jpg",
    alt: "A car tire and wheel",
  },
  "hvac-climate": {
    src: "/images/stock/hvac.jpg",
    alt: "Car window glass and trim",
  },
  "fuel-ignition": {
    src: "/images/stock/ignition.jpg",
    alt: "A spark plug",
  },
  "preventive-maintenance": {
    src: "/images/stock/maintenance.jpg",
    alt: "Engine oil being added",
  },
  "other-services": {
    src: "/images/stock/other.jpg",
    alt: "A car side window",
  },
  "mobile-tint": {
    src: "/images/stock/tint.jpg",
    alt: "Car window glass and trim",
  },
  "mobile-body": {
    src: "/images/stock/body.jpg",
    alt: "Car window glass and trim",
  },
  "mobile-paint": {
    src: "/images/stock/paint.jpg",
    alt: "A painted car bumper and exhaust tip",
  },
  "mobile-tires": {
    src: "/images/stock/tires.jpg",
    alt: "A car tire and wheel",
  },
  hero: {
    src: "/images/stock/hero.jpg",
    alt: "A car windshield and wiper",
  },
};

export function stockImage(id: string): StockImage | null {
  return STOCK[id] ?? null;
}
