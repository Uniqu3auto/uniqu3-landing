import type { Metadata } from "next";

import { Splash } from "@/components/Splash";

export const metadata: Metadata = {
  title: "UNIQU3 — Mobile Mechanics",
};

export default function Page() {
  return <Splash />;
}
