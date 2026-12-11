import type { Metadata } from "next";

import { GuestZipScreen } from "@/components/GuestZipScreen";

export const metadata: Metadata = { title: "ZIP code — UNIQU3" };

export default function Page() {
  return <GuestZipScreen />;
}
