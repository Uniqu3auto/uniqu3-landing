import { SiteShell } from "@/components/site-shell";
import { NOT_AVAILABLE_BODY, NOT_AVAILABLE_TITLE } from "@/lib/copy";

export default function Page() {
  return (
    <SiteShell>
      <main className="mx-auto max-w-xl px-5 py-16 text-center">
        <h1 className="text-3xl font-semibold text-[#292b26]">{NOT_AVAILABLE_TITLE}</h1>
        <p className="mt-4 text-sm leading-relaxed text-[#5c584f]">{NOT_AVAILABLE_BODY}</p>
        <p className="mt-4 text-sm text-[#5c584f]">No request was saved. Booking stays closed until a ZIP is live.</p>
      </main>
    </SiteShell>
  );
}
