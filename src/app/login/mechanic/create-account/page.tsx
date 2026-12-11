import type { Metadata } from "next";
import { CreateAccount } from "@/components/CreateAccount";

export const metadata: Metadata = { title: "Create mechanic account — UNIQU3" };

export default function Page() {
  return <CreateAccount role="mechanic" />;
}
