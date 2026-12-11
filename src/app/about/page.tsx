import type { Metadata } from "next";

import { LandingPage } from "@/components/LandingPage";

export const metadata: Metadata = {
  title: "UNIQU3 — Professional Auto Repair. Wherever You Are.",
  description:
    "UNIQU3 connects vehicle owners with professional mobile mechanics who come to you. Join the waitlist before launch.",
};

export default function AboutPage() {
  return <LandingPage />;
}
