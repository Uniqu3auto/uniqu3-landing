import type { Metadata } from "next";

import { RoleAuth } from "@/components/role-auth";

export const metadata: Metadata = { title: "Customer sign in — UNIQU3" };

export default function Page() {
  return <RoleAuth role="customer" />;
}
