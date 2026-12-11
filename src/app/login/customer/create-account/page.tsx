import type { Metadata } from "next";
import { CreateAccount } from "@/components/CreateAccount";

export const metadata: Metadata = { title: "Create customer account — UNIQU3" };

export default function Page() {
  return <CreateAccount role="customer" />;
}
