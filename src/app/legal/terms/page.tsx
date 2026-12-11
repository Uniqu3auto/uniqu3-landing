import { LEGAL_NAME, LEGAL_REGION } from "@/lib/brand";

function Body() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="text-4xl font-semibold">Terms</h1>
      <div className="glass mt-6 space-y-4 rounded-3xl p-6 text-sm leading-relaxed text-mist">
        <p>
          UNIQU3 is operated by {LEGAL_NAME}, a {LEGAL_REGION} limited liability company.
        </p>
        <p>
          This version lets you send a booking request. Sending a request does not guarantee that a mechanic is available. Matching, pricing, and payment are not part of this version.
        </p>
        <p>You agree that the information you send is accurate to the best of your knowledge.</p>
        <p>Full terms will be published by {LEGAL_NAME}. This page is the notice of who operates the site and what this version does.</p>
      </div>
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
