"use client";

import Link from "next/link";

import { getSupabase } from "@/lib/supabase";

export function Header({ email, signedIn = Boolean(email) }: { email: string | null; signedIn?: boolean }) {
  async function signOut() {
    await getSupabase()?.auth.signOut();
    window.location.assign("/");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-gold/40 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
        <Link href="/home" className="notranslate text-lg font-semibold tracking-tight text-[#292b26]" translate="no">
          UNIQU<span className="text-gold">3</span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4">
          {signedIn ? (
            <>
              <span className="hidden max-w-40 truncate text-sm text-ash sm:inline">{email}</span>
              <button type="button" onClick={signOut} className="text-sm text-ash">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" className="text-sm text-[#292b26]">
              Sign in
            </Link>
          )}
          <Link href="/book?fresh=1" data-testid="header-book" className="btn-gold !min-h-0 px-4 py-2 text-sm">
            Book a mechanic
          </Link>
        </nav>
      </div>
    </header>
  );
}
