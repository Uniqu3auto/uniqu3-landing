import type { Metadata } from "next";

import { MarketingHome } from "@/components/marketing-home";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "UNIQU3",
  description: "Repairs at your car, wherever it is parked.",
};

export default function Page() {
  return (
    <SiteShell>
      <MarketingHome />
    </SiteShell>
  );
}
