"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { BookingFlow } from "@/components/booking-flow";
import { SiteShell } from "@/components/site-shell";
import { NOT_AVAILABLE_BODY, NOT_AVAILABLE_TITLE } from "@/lib/copy";

function BookInner() {
  const params = useSearchParams();
  return (
    <SiteShell>
      <p className="mx-auto max-w-3xl px-5 pt-6 text-sm text-[#292b26]" data-testid="availability">
        {NOT_AVAILABLE_TITLE} {NOT_AVAILABLE_BODY}
      </p>
      <BookingFlow
        initialCategory={params.get("category")}
        initialService={params.get("service")}
        initialConcern={params.get("concern") ?? ""}
        initialServiceType={params.get("serviceType") ?? ""}
        fresh={params.get("fresh") === "1"}
      />
    </SiteShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-[#292b26]">Loading…</p>}>
      <BookInner />
    </Suspense>
  );
}
