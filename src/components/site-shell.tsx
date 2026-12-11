"use client";

import { useAuth } from "@/lib/auth";

import { Footer } from "./footer";
import { Header } from "./header";
import { TabBar } from "./tab-bar";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-[#1e1f1b] text-[#f7f4ee]">
      <div className="atmosphere" />
      <Header email={session?.user.email ?? null} signedIn={Boolean(session)} />
      <div id="main" className="flex-1">
        {children}
      </div>
      <Footer />
      <TabBar />
    </div>
  );
}
