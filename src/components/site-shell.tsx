"use client";

import { useAuth } from "@/lib/auth";

import { Footer } from "./footer";
import { Header } from "./header";
import { TabBar } from "./tab-bar";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  return (
    <div className="customer-site theme-customer flex min-h-dvh flex-1 flex-col bg-[#f6f4ef] text-[#292b26]">
      <Header email={session?.user.email ?? null} signedIn={Boolean(session)} />
      <div id="main" className="flex-1">
        {children}
      </div>
      <Footer />
      <TabBar />
    </div>
  );
}
