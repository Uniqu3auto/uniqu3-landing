import { ALL_SERVICES, getService, type ServiceItem } from "./catalog";

const RULES: { test: RegExp; names: string[] }[] = [
  {
    test: /grind|squeal|squeak|brake|rotor|\bpad\b/,
    names: ["Brake pads and rotor replacement", "Brake inspection and diagnostics", "Parking brake repairs"],
  },
  {
    test: /battery|won'?t start|wont start|no start|jump start|dead/,
    names: ["Battery testing and replacement", "Starter diagnostics and replacement"],
  },
  {
    test: /tint|window film/,
    names: ["Full car tint", "Front windows", "Tint removal"],
  },
  {
    test: /detail|car wash|wash my car|clean my car|interior clean|vacuum/,
    names: ["Interior and exterior detailing", "Interior detailing", "Exterior detailing"],
  },
  { test: /\bdent\b/, names: ["Dent repair", "Scratch repair"] },
  { test: /scratch/, names: ["Scratch repair", "Touch-up"] },
  { test: /bumper/, names: ["Bumper repair", "Bumper paint"] },
  { test: /paint|touch-?up/, names: ["Touch-up", "Panel paint", "Bumper paint"] },
  {
    test: /\bflat\b|tire|tyre|tpms|balanc/,
    names: ["Flat repair", "Tire replacement", "Tire rotation", "Mounting and balancing"],
  },
  {
    test: /\boil\b/,
    names: ["Oil and filter changes", "Engine oil leaks"],
  },
  {
    test: /\bac\b|a\/c|air condition|not cold|blows warm/,
    names: ["AC diagnostics and repair", "Refrigerant leak detection"],
  },
  {
    test: /heat|heater|no heat/,
    names: ["Heater system diagnostics", "Thermostat replacement"],
  },
  {
    test: /exhaust|muffler|catalytic/,
    names: ["Muffler and resonator replacement", "Exhaust leak diagnosis and repair"],
  },
  {
    test: /check engine|engine light|cel\b/,
    names: ["Check engine light diagnosis", "Engine diagnostics and troubleshooting"],
  },
  {
    test: /overheat|coolant|radiator/,
    names: ["Coolant leaks", "Thermostat replacement", "Coolant service"],
  },
  {
    test: /spark|misfire|rough idle/,
    names: ["Spark plug replacement", "Ignition misfire diagnosis", "Misfire and rough idle diagnosis"],
  },
  {
    test: /steer|align|pulls|vibration/,
    names: ["Suspension noise and vibration diagnosis", "Tie rods and ball joints"],
  },
  {
    test: /transmission|won'?t shift|slips/,
    names: ["Transmission diagnostics", "Transmission fluid and filter service"],
  },
  {
    test: /leak|drip|puddle/,
    names: ["Leak detection and pressure testing", "Engine oil leaks", "Coolant leaks"],
  },
  {
    test: /used car|pre-?purchase|buying|before i buy/,
    names: ["Pre-purchase vehicle inspection", "Used vehicle condition assessment", "OBD-II scan and fault report"],
  },
  {
    test: /noise|rattle|clunk/,
    names: ["Suspension noise and vibration diagnosis", "Exhaust leak diagnosis and repair"],
  },
];

export function diagnosticService(): ServiceItem {
  const found = ALL_SERVICES.find((service) => service.name === "Full-system computer diagnostics");
  if (!found) throw new Error("Diagnostic service is missing from the catalog");
  return found;
}

export function matchProblem(text: string): ServiceItem[] {
  const normalized = text.toLowerCase();
  const scores = new Map<string, number>();
  const words = normalized.split(/[^a-z0-9]+/).filter((word) => word.length > 3);

  for (const service of ALL_SERVICES) {
    const name = service.name.toLowerCase();
    let score = 0;
    for (const word of words) {
      if (name.includes(word)) score += 3;
    }
    if (score > 0) scores.set(service.id, score);
  }

  for (const rule of RULES) {
    if (!rule.test.test(normalized)) continue;
    rule.names.forEach((name, index) => {
      const service = ALL_SERVICES.find((item) => item.name === name);
      if (!service) return;
      scores.set(service.id, (scores.get(service.id) ?? 0) + 8 - index);
    });
  }

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => getService(id))
    .filter((service): service is ServiceItem => Boolean(service));
}
