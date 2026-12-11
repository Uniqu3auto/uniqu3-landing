import Link from "next/link";

// PREVIEW mock. Not a live mechanic, not a live location, and not a paid map.
const TILES = [
  [9334, 12692],
  [9335, 12692],
  [9336, 12692],
  [9334, 12693],
  [9335, 12693],
  [9336, 12693],
];

function Body() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <p className="text-xs uppercase tracking-[0.22em] text-gold">Preview only</p>
      <h1 className="mt-3 text-4xl font-semibold">Your mechanic is on the way</h1>
      <p className="mt-3 max-w-xl text-ash">
        This is a visual preview. Live tracking is not on, and UNIQU3 is not following a vehicle.
      </p>
      <div className="relative mt-8 overflow-hidden rounded-3xl border border-gold/40 shadow-[0_0_28px_rgba(216,173,67,0.35)]">
        <div className="grid grid-cols-3" aria-hidden>
          {TILES.map(([x, y]) => (
            <img
              key={`${x}-${y}`}
              alt=""
              className="h-28 w-full object-cover sm:h-36"
              src={`https://tile.openstreetmap.org/15/${x}/${y}.png`}
            />
          ))}
        </div>
        <svg viewBox="0 0 300 200" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <path d="M40 160 C 90 150, 120 90, 170 100 S 240 70, 270 40" fill="none" stroke="#D8AD43" strokeWidth="5" strokeLinecap="round" />
          <circle cx="270" cy="40" r="7" fill="#D8AD43" />
        </svg>
        <p className="absolute left-3 top-3 rounded-full border border-gold bg-white/90 px-3 py-1 text-sm font-semibold text-[#292b26]">
          Preview route
        </p>
        <p className="absolute bottom-2 right-3 rounded bg-white/80 px-1 text-[10px] text-charcoal">© OpenStreetMap</p>
      </div>
      <section className="mt-4 flex items-center gap-4 rounded-3xl border border-gold/40 bg-white p-5 text-[#292b26]">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-gold bg-[#fffaf0] text-gold" aria-hidden>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="12" cy="8" r="3" />
            <path d="M6 19c1.2-3 3.2-4.5 6-4.5S16.8 16 18 19" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold">Preview mechanic</p>
          <p className="text-sm text-[#C8C9C2]">Placeholder only. This is not a real person.</p>
          <div className="mt-3 flex gap-2">
            <a className="btn-gold !min-h-0 px-4 py-2 text-sm" href="/book">
              Call is not live
            </a>
            <a className="btn-ghost !min-h-0 px-4 py-2 text-sm" href="/book">
              Text is not live
            </a>
          </div>
        </div>
      </section>
      <Link href="/home" className="btn-ghost mt-6">
        Back home
      </Link>
    </main>
  );
}

import { SiteShell } from "@/components/site-shell";

export default function Page() {
  return (
    <SiteShell>
      <Body />
    </SiteShell>
  );
}
