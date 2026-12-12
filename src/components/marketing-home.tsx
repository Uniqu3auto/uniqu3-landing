import Link from "next/link";
import { HERO, HOME_ROWS } from "@/lib/home-rows";
import { MyCar } from "@/components/my-car";
import { ProblemCard } from "@/components/problem-card";
import { JobPhotos } from "@/components/job-photos";
import { Reviews } from "@/components/reviews";
import { ServiceRow } from "@/components/service-row";
import { ServiceTiles } from "@/components/service-tiles";

const POINTS = [
  "Mobile service, we come to you",
  "Mobile mechanics across the United States, expanding worldwide.",
  "Book online in minutes",
];

export function MarketingHome() {
  return (
    <main className="pb-24 md:pb-10">
      <section className="relative overflow-hidden bg-white">
        <div className="mx-auto grid max-w-6xl md:grid-cols-[1.1fr_0.9fr]">
          <div className="relative z-10 px-5 pb-8 pt-8 md:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Mobile automotive service</p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.05] text-[#292b26] md:text-6xl">Repairs at your car.</h1>
            <p className="text-4xl font-semibold leading-[1.05] text-gold md:text-6xl">Wherever it is parked.</p>
            <form action="/search" className="mt-6 max-w-xl">
              <label className="sr-only" htmlFor="car-search">
                What does your car need?
              </label>
              <input id="car-search" name="q" className="field rounded-full" placeholder="What does your car need?" />
            </form>
          </div>
          <div className="relative min-h-72 md:min-h-full">
            <picture className="absolute inset-0 block">
              <source type="image/webp" srcSet={HERO.webpSrcSet} sizes={HERO.sizes} />
              <img
                src={HERO.src}
                srcSet={HERO.srcSet}
                sizes={HERO.sizes}
                width={HERO.width}
                height={HERO.height}
                alt={HERO.alt}
                className="h-full min-h-72 w-full object-cover object-center"
              />
            </picture>
            <div className="gold-slash absolute inset-y-0 left-0 w-10 origin-center md:w-14" aria-hidden />
          </div>
        </div>
      </section>

      <section className="border-y border-gold/30 bg-[#fffaf0]" aria-label="How UNIQU3 works">
        <ul className="mx-auto grid max-w-6xl gap-4 px-5 py-5 sm:grid-cols-3">
          {POINTS.map((point) => (
            <li key={point} className="flex items-center gap-3 text-sm font-semibold text-[#292b26]">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold text-gold" aria-hidden>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
              {point}
            </li>
          ))}
        </ul>
      </section>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#F6E7C1] via-[#E7D3A2] to-[#CDB07A] py-8">
        <img
          src="/images/stock/unique/engine-bay.jpg"
          alt=""
          aria-hidden
          className="pointer-events-none absolute right-0 top-0 h-full w-[46%] object-cover opacity-20"
        />
        <div className="gold-slash absolute bottom-8 left-0 h-3 w-36" aria-hidden />
        <ServiceTiles />
      </section>

      <ProblemCard />
      <MyCar />

      {HOME_ROWS.map((row) => (
        <ServiceRow key={row.id} id={row.id} title={row.title} cards={row.cards} dark />
      ))}

      <section className="relative mx-5 my-10 overflow-hidden bg-gold px-6 py-8 text-charcoal md:mx-auto md:max-w-6xl" style={{ clipPath: "polygon(0 10%, 100% 0, 100% 90%, 0 100%)" }}>
        <h2 className="text-3xl font-semibold">Ready for a visit?</h2>
        <p className="mt-2 max-w-xl text-sm">Book a mobile mechanic, or tint, body, paint, tires, and detailing, at the car.</p>
        <Link href="/book?fresh=1" className="mt-5 inline-flex rounded-full bg-charcoal px-5 py-3 text-sm font-semibold text-white">
          Book now
        </Link>
      </section>

      <JobPhotos />
      <Reviews />
    </main>
  );
}
