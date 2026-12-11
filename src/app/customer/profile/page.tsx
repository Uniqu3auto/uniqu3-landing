import type { Metadata } from "next";
import { ProfileEditor } from "@/components/ProfileEditor";

export const metadata: Metadata = { title: "Customer profile — UNIQU3" };

export default function Page() {
  return <ProfileEditor role="customer" />;
}
