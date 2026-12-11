import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteShell } from "@/components/site-shell";
import { homeRow } from "@/lib/home-rows";

export function generateStaticParams() {
  return ["categories", "mobile", "popular", "quick", "road-trip", "winter"].map((row) => ({ row }));
}

export default async function Page({ params }: { params: Promise<{ row: string }> }) {
  const { row: id } = await params;
  const row = homeRow(id);
  if (!row) notFound();
  return (
    <SiteShell>
      <main className="mx-auto max-w-5xl px-5 py-8 pb-28" data-testid="see-all">
        <p className="text-sm text-ash">See all</p>
        <h1 className="mt-1 text-3xl font-semibold">{row.title}</h1>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {row.cards.map((card) => (
            <Link key={card.title} href={card.href} className="block">
              <img src={card.image} alt={card.alt} className="aspect-[4/3] w-full rounded-2xl object-cover" />
              <p className="mt-2 text-sm font-medium">{card.title}</p>
            </Link>
          ))}
        </div>
      </main>
    </SiteShell>
  );
}
