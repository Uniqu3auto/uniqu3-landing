import Link from "next/link";

const TILES = [
  { title: "Mechanics", href: "/browse/categories", icon: "wrench" },
  { title: "Tint", href: "/book?fresh=1&category=mobile-tint", icon: "window" },
  { title: "Body", href: "/book?fresh=1&category=mobile-body", icon: "panel" },
  { title: "Paint", href: "/book?fresh=1&category=mobile-paint", icon: "spray" },
  { title: "Tires", href: "/book?fresh=1&category=mobile-tires", icon: "tire" },
  { title: "Detailing", href: "/book?fresh=1&category=mobile-detailing", icon: "sparkle" },
] as const;

function Icon({ name }: { name: string }) {
  const common = { width: 36, height: 36, viewBox: "0 0 24 24", fill: "none", stroke: "#D8AD43", strokeWidth: 1.6 };
  if (name === "window") {
    return (
      <svg {...common} aria-hidden>
        <path d="M4 16 8 7h8l4 9" />
        <path d="M3 16h18v3H3z" />
      </svg>
    );
  }
  if (name === "panel") {
    return (
      <svg {...common} aria-hidden>
        <path d="M4 8c4-3 12-3 16 0v9H4z" />
        <path d="M8 12h3" />
      </svg>
    );
  }
  if (name === "spray") {
    return (
      <svg {...common} aria-hidden>
        <path d="M8 10h5v8H8z" />
        <path d="M13 12h3l2-2M6 8h4M9 6v4" />
      </svg>
    );
  }
  if (name === "tire") {
    return (
      <svg {...common} aria-hidden>
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    );
  }
  if (name === "sparkle") {
    return (
      <svg {...common} aria-hidden>
        <path d="M10 4c.6 3.4 2.6 5.4 6 6-3.4.6-5.4 2.6-6 6-.6-3.4-2.6-5.4-6-6 3.4-.6 5.4-2.6 6-6z" />
        <path d="M18 14c.3 1.6 1.1 2.4 2.5 2.7-1.4.3-2.2 1.1-2.5 2.7-.3-1.6-1.1-2.4-2.5-2.7 1.4-.3 2.2-1.1 2.5-2.7z" />
      </svg>
    );
  }
  return (
    <svg {...common} aria-hidden>
      <path d="M14 7 17 10 9 18H6v-3z" />
      <path d="M4 20h6" />
    </svg>
  );
}

export function ServiceTiles() {
  return (
    <section className="relative z-10 px-5 text-charcoal" aria-labelledby="service-tiles" data-testid="service-tiles">
      <h2 id="service-tiles" className="text-3xl font-semibold tracking-tight md:text-5xl">
        What do you need?
      </h2>
      <p className="mt-1 text-2xl font-semibold text-charcoal md:text-3xl">Mechanics, tint, body, paint, tires, and detailing.</p>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        {TILES.map((tile) => (
          <Link
            key={tile.title}
            href={tile.href}
            className="flex min-h-32 flex-col justify-between rounded-3xl border border-gold bg-white p-4 text-[#292b26]"
          >
            <Icon name={tile.icon} />
            <span className="text-lg font-semibold">{tile.title}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
