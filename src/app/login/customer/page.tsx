import type { Metadata } from "next";
import { SignIn } from "@/components/SignIn";

export const metadata: Metadata = { title: "Customer sign in — UNIQU3" };

export default function Page() {
  return <SignIn role="customer" />;
}
