"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

import { SiteShell } from "@/components/site-shell";
import { searchServices } from "@/lib/catalog";

function SearchInner() {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const results = query.trim() ? searchServices(query.trim()) : [];
  return (
    <SiteShell>
      <main className="mx-auto max-w-3xl px-5 py-8 pb-28">
        <h1 className="text-3xl font-semibold">Search car services</h1>
        <form className="mt-4" onSubmit={(event) => event.preventDefault()}>
          <input
            className="field rounded-full"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="What does your car need?"
            aria-label="What does your car need?"
          />
        </form>
        <div className="mt-6 space-y-3" data-testid="search-results">
          {!query.trim() ? <p className="text-sm text-ash">Type a car repair, such as brakes, tint, or oil.</p> : null}
          {query.trim() && results.length === 0 ? <p className="text-sm text-ash">No service uses those words. Try a shorter word, like brake or battery.</p> : null}
          {results.map((service) => (
            <Link key={service.id} href={`/book?fresh=1&service=${service.id}`} className="block rounded-2xl border border-gold/40 bg-white p-4">
              <p className="font-semibold text-[#292b26]">{service.name}</p>
              <p className="mt-1 text-sm text-ash">{service.categoryName}</p>
            </Link>
          ))}
        </div>
      </main>
    </SiteShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-[#292b26]">Loading…</p>}>
      <SearchInner />
    </Suspense>
  );
}
