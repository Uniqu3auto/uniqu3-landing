import type { Metadata } from "next";

import { RoleAuth } from "@/components/role-auth";

export const metadata: Metadata = { title: "Create customer account — UNIQU3" };

export default function Page() {
  return <RoleAuth role="customer" initialMode="signup" />;
}
