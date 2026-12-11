import type { Metadata } from "next";
import { ForgotPassword } from "@/components/ForgotPassword";

export const metadata: Metadata = { title: "Forgot password — UNIQU3" };

export default function Page() {
  return <ForgotPassword role="mechanic" />;
}
