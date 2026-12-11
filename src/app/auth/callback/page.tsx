import type { Metadata } from "next";

import { AuthCallback } from "@/components/AuthCallback";

export const metadata: Metadata = { title: "Signing in — UNIQU3", robots: { index: false, follow: false } };

export default function Page() {
  return <AuthCallback />;
}
