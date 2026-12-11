import type { Metadata } from "next";

import { SplashScreen } from "@/components/splash-screen";

export const metadata: Metadata = { title: "UNIQU3 — Mobile Mechanics" };

export default function Page() {
  return <SplashScreen />;
}
