import { ALL_SERVICES } from "./catalog";

export type HomeCard = {
  title: string;
  href: string;
  image: string;
  alt: string;
};

function serviceHref(name: string, categoryId?: string): string {
  const found = ALL_SERVICES.find(
    (service) => service.name === name && (!categoryId || service.categoryId === categoryId),
  );
  if (!found) throw new Error(`Missing service: ${name}`);
  return `/book?fresh=1&service=${found.id}`;
}

function photo(file: string, title: string, href: string, alt: string): HomeCard {
  return { title, href, image: `/images/stock/unique/${file}`, alt };
}

/** Same card, using one of the owner's own job photos. */
function jobPhoto(file: string, title: string, href: string, alt: string): HomeCard {
  return { title, href, image: `/assets/jobs/${file}`, alt };
}

export const HERO = {
  src: "/images/hero/volvo-v8-768.jpg",
  srcSet: "/images/hero/volvo-v8-480.jpg 480w, /images/hero/volvo-v8-768.jpg 768w, /images/hero/volvo-v8-1140.jpg 1140w",
  webpSrcSet:
    "/images/hero/volvo-v8-480.webp 480w, /images/hero/volvo-v8-768.webp 768w, /images/hero/volvo-v8-1140.webp 1140w",
  sizes: "(min-width: 768px) 520px, 100vw",
  width: 1140,
  height: 870,
  alt: "A Volvo V8 engine with the intake manifold on top",
};

export type HomeRow = { id: string; title: string; cards: HomeCard[] };

export const HOME_ROWS: HomeRow[] = [
  {
    id: "categories",
    title: "Mobile mechanic",
    cards: [
      photo("brake-job.jpg", "Braking, Steering & Suspension", "/book?fresh=1&category=braking-steering-suspension", "A brake disc on a car with the wheel off"),
      photo("exhaust.jpg", "Exhaust & Emissions System", "/book?fresh=1&category=exhaust-emissions", "A car exhaust and muffler"),
      photo("engine-bay.jpg", "Engine & Mechanical Systems", "/book?fresh=1&category=engine-mechanical", "An open car engine bay"),
      photo("cv-joint.jpg", "Transmission & Drivetrain", "/book?fresh=1&category=transmission-drivetrain", "A car axle joint"),
      photo("dipstick.jpg", "Fluid Leaks & Fluid Systems", "/book?fresh=1&category=fluid-leaks", "Engine oil on a dipstick"),
      photo("obd-port.jpg", "Advanced & Specialized Diagnostics", "/book?fresh=1&category=advanced-diagnostics", "A car diagnostic port"),
      photo("old-axle.jpg", "Pre-Purchase & Vehicle Inspections", "/book?fresh=1&category=pre-purchase-inspections", "A car axle and suspension"),
      photo("battery-rust.jpg", "Electrical, Starting & Charging", "/book?fresh=1&category=electrical-starting-charging", "A corroded car battery terminal"),
      photo("tire-tread.jpg", "Tires, Wheels & Wheel Bearings", "/book?fresh=1&category=tires-wheels-bearings", "Close view of tire tread"),
      photo("ac-compressor.jpg", "HVAC & Climate Control", "/book?fresh=1&category=hvac-climate", "A cutaway car air-conditioning compressor"),
      photo("spark-one.jpg", "Fuel & Ignition Systems", "/book?fresh=1&category=fuel-ignition", "A spark plug"),
      photo("oil-filter.jpg", "Preventive Maintenance", "/book?fresh=1&category=preventive-maintenance", "An engine oil filter on a car"),
      photo("fuses.jpg", "Other Automotive Services", "/book?fresh=1&category=other-services", "Fuses in a car fuse box"),
    ],
  },
  {
    id: "mobile",
    title: "More mobile services",
    cards: [
      photo("window.jpg", "Window tint", "/book?fresh=1&category=mobile-tint", "Car window glass and trim"),
      photo("body-glass.jpg", "Body work", "/book?fresh=1&category=mobile-body", "Broken car window glass and a dented roof"),
      photo("paint-car.jpg", "Paint", "/book?fresh=1&category=mobile-paint", "Painted car bodywork and a bumper"),
      photo("spare-tire.jpg", "Tires", "/book?fresh=1&category=mobile-tires", "A spare tire and wheel on a car"),
      jobPhoto("job_33.jpg", "Detailing", "/book?fresh=1&category=mobile-detailing", "A clean car parked in an alley"),
    ],
  },
  {
    id: "popular",
    title: "Popular repairs",
    cards: [
      photo("brake-pads.jpg", "Brake pads and rotor replacement", serviceHref("Brake pads and rotor replacement"), "Four car brake pads"),
      photo("oil-filter-cut.jpg", "Oil and filter changes", serviceHref("Oil and filter changes"), "An oil filter cut open"),
      photo("obd-plug.jpg", "Check engine light diagnosis", serviceHref("Check engine light diagnosis"), "An OBD diagnostic connector"),
      photo("bulbs.jpg", "Accessory installation", serviceHref("Accessory installation"), "A vehicle light bulb"),
    ],
  },
  {
    id: "quick",
    title: "Quick fixes",
    cards: [
      photo("flat-close.jpg", "Flat repair", serviceHref("Flat repair", "mobile-tires"), "A flat tire close up"),
      photo("spark-plugs.jpg", "Spark plug replacement", serviceHref("Spark plug replacement"), "Two spark plugs on a bench"),
      photo("dipstick-bay.jpg", "Engine oil leaks", serviceHref("Engine oil leaks"), "An engine oil dipstick in the engine bay"),
      photo("tire-face.jpg", "Tire pressure and leak diagnosis", serviceHref("Tire pressure and leak diagnosis"), "The face of a car tire"),
    ],
  },
  {
    id: "road-trip",
    title: "Before a road trip",
    cards: [
      photo("flat-side.jpg", "Tire inspection", serviceHref("Tire inspection"), "A car tire sitting low on the gravel"),
      photo("strut.jpg", "Suspension noise and vibration diagnosis", serviceHref("Suspension noise and vibration diagnosis"), "A suspension strut and spring"),
      photo("timing-belt.jpg", "Timing belt maintenance", serviceHref("Timing belt maintenance"), "A timing belt on an engine"),
    ],
  },
  {
    id: "winter",
    title: "Winter car prep",
    cards: [
      photo("cabin-filter.jpg", "Cabin air filter replacement", serviceHref("Cabin air filter replacement"), "A dirty cabin air filter"),
      photo("hose.jpg", "Coolant service", serviceHref("Coolant service"), "A hose clamp on an engine hose"),
    ],
  },
];

export function homeRow(id: string): HomeRow | null {
  return HOME_ROWS.find((row) => row.id === id) ?? null;
}

export function everyHomePhoto(): string[] {
  return [HERO.src, ...HOME_ROWS.flatMap((row) => row.cards.map((card) => card.image))];
}
