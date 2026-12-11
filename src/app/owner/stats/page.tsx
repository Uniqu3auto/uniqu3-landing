import type { Metadata } from "next";
import { OwnerStats } from "@/components/OwnerStats";

export const metadata: Metadata = {
  title: "Owner stats — UNIQU3",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <OwnerStats />;
}
