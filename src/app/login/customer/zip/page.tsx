import type { Metadata } from "next";
import { ZipScreen } from "@/components/ZipScreen";

export const metadata: Metadata = { title: "ZIP code — UNIQU3" };

export default function Page() {
  return <ZipScreen role="customer" />;
}
