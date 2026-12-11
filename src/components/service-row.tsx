import Link from "next/link";
import type { HomeCard } from "@/lib/home-rows";

export function ServiceRow({ id, title, cards, dark = false }: { id: string; title: string; cards: HomeCard[]; dark?: boolean }) {
  return (
    <section className={dark ? "bg-charcoal py-8 text-white" : "py-2"} aria-labelledby={`row-${id}`}>
      <div className="flex items-baseline justify-between gap-3 px-5">
        <h2 id={`row-${id}`} className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
          {title}
        </h2>
        <Link href={`/browse/${id}`} className={`text-sm font-semibold ${dark ? "text-gold" : "text-gold"}`}>
          See all
        </Link>
      </div>
      <div className="mt-4 flex gap-4 overflow-x-auto px-5 pb-1">
        {cards.map((card) => (
          <Link key={`${id}-${card.title}`} href={card.href} className="relative h-48 w-56 shrink-0 overflow-hidden rounded-3xl">
            <img src={card.image} alt={card.alt} className="h-full w-full object-cover" />
            <span className="absolute inset-x-3 bottom-3 rounded-2xl bg-white/75 px-3 py-2 text-sm font-semibold text-charcoal backdrop-blur-md">
              {card.title}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
