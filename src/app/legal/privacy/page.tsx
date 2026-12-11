import { LEGAL_NAME, LEGAL_REGION } from "@/lib/brand";

function Body() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="text-4xl font-semibold">Privacy</h1>
      <div className="glass mt-6 space-y-4 rounded-3xl p-6 text-sm leading-relaxed text-mist">
        <p>
          {LEGAL_NAME}, a {LEGAL_REGION} limited liability company, operates UNIQU3.
        </p>
        <p>
          This version stores the name, phone, email, vehicle, problem description, location, appointment preference, photos and videos you upload, and the time the request was received. That information is kept so the booking and its reference number exist.
        </p>
        <p>This version does not take payment. Uploaded files stay with the booking.</p>
        <p>A fuller privacy policy will be published by {LEGAL_NAME}. This page names the company and what the booking form stores today.</p>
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
