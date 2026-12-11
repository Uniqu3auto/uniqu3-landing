import type { Metadata } from "next";
import { SideHome } from "@/components/SideHome";

export const metadata: Metadata = { title: "Mechanic home — UNIQU3" };

export default function Page() {
  return <SideHome role="mechanic" />;
}
