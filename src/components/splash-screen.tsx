"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { LEGAL_FOOTER } from "@/lib/copy";
import { recordClick } from "@/lib/track-click";

export function SplashScreen() {
  const router = useRouter();
  const [hint, setHint] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [browseSoon, setBrowseSoon] = useState(false);
  const startX = useRef<number | null>(null);

  useEffect(() => {
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  function go(role: "customer" | "mechanic") {
    router.push(`/login/${role}`);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        go("customer");
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        go("mechanic");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <main
      className="splash fixed inset-0 z-50 bg-black"
      data-testid="splash"
      tabIndex={0}
      autoFocus
      role="region"
      aria-label="Swipe Left For Mechanics. Swipe Right For Customers."
    >
      <img
        src="/brand/splash.jpg"
        alt=""
        className={`h-full w-full object-cover object-center ${reduceMotion ? "" : "splash-glow"}`}
      />
      <div className="splash-logo">
        <div className="splash-logo-frame">
          <img className="notranslate" translate="no" src="/brand/logo.png" alt="UNIQU3 Mobile Mechanics" />
          {hint ? null : (
            <p className="splash-tap" data-testid="tap-to-sign-in">
              Tap To Sign In
            </p>
          )}
        </div>
      </div>
      <div
        className="absolute inset-0 z-10"
        onPointerDown={(event) => {
          if (event.target instanceof Element && event.target.closest("a, button")) return;
          startX.current = event.clientX;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={(event) => {
          if (startX.current === null) return;
          const delta = event.clientX - startX.current;
          startX.current = null;
          if (delta >= 56) go("customer");
          else if (delta <= -56) go("mechanic");
          else setHint(true);
        }}
        onPointerCancel={() => {
          startX.current = null;
        }}
      />
      {hint ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-28 z-20 text-center text-white" data-testid="splash-hint">
          <p className="splash-hint-line" data-testid="swipe-hint">
            <span className={reduceMotion ? "text-gold" : "splash-nudge-left text-gold"} aria-hidden>
              &lt;
            </span>
            {" Swipe Left For Mechanics - Swipe Right For Customers "}
            <span className={reduceMotion ? "text-gold" : "splash-nudge-right text-gold"} aria-hidden>
              &gt;
            </span>
          </p>
          <div className="pointer-events-auto mt-4 flex justify-center gap-3">
            <button type="button" className="rounded-full border border-gold/70 px-4 py-2 text-sm text-white" onClick={() => go("mechanic")}>
              Mechanic
            </button>
            <button type="button" className="rounded-full border border-gold/70 px-4 py-2 text-sm text-white" onClick={() => go("customer")}>
              Customer
            </button>
          </div>
        </div>
      ) : null}
      <button
        type="button"
        className="absolute bottom-10 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap px-2 text-sm text-[#E7E2D6]"
        onClick={() => {
          // Browsing without an account stays off until the MVP is finished:
          // log the click as before, but stay on the splash and show a note.
          recordClick("browse_without_signin");
          setBrowseSoon(true);
        }}
      >
        Browse without signing in
      </button>
      {browseSoon ? (
        <p
          role="status"
          data-testid="browse-coming-soon"
          className="absolute bottom-[4.25rem] left-1/2 z-20 w-max max-w-[90vw] -translate-x-1/2 text-center text-sm text-[#E7E2D6]"
        >
          Browsing is coming soon. Please sign in for now.
        </p>
      ) : null}
      <p className="absolute inset-x-0 bottom-3 z-20 text-center text-[10px] text-white/40">{LEGAL_FOOTER}</p>
    </main>
  );
}
