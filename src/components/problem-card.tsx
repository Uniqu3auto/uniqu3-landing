"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const PHRASES = [
  "my brakes grind when I stop",
  "the AC is blowing warm",
  "I need the windows tinted",
  "there's a dent in the door",
  "the battery is dead",
];

export function ProblemCard() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % PHRASES.length), 2800);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Link href="/describe" data-testid="tell-problem" className="gold-glow-live mx-5 mt-6 block rounded-3xl bg-charcoal p-5 text-white">
      <p className="text-xs uppercase tracking-[0.18em] text-gold">Start here</p>
      <h2 className="mt-2 text-2xl font-semibold">Just tell us the problem</h2>
      <p className="mt-3 text-sm text-[#C8C9C2]" aria-live="polite">
        Try: “{PHRASES[index]}”
      </p>
    </Link>
  );
}
