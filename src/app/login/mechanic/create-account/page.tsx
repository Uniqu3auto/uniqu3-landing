import type { Metadata } from "next";

import { RoleAuth } from "@/components/role-auth";

export const metadata: Metadata = { title: "Create mechanic account — UNIQU3" };

export default function Page() {
  return <RoleAuth role="mechanic" initialMode="signup" />;
}
