import type { Metadata } from "next";
import { ResetPassword } from "@/components/ResetPassword";

export const metadata: Metadata = { title: "Reset password — UNIQU3" };

export default function Page() {
  return <ResetPassword role="mechanic" />;
}
