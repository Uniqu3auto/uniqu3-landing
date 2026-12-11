"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Streaks } from "@/components/Streaks";
import { LEGAL_FOOTER, SWIPE_HINT } from "@/lib/copy";
import type { Role } from "@/lib/types";

const THRESHOLD = 72;

export function Splash() {
  const router = useRouter();
  const [revealed, setRevealed] = useState(false);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const drag = useRef(false);
  const origin = useRef(0);
  const delta = useRef(0);
  const left = useRef(false);
  const reduced = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reduced.current = reduce;
    setReduceMotion(reduce);
  }, []);

  function go(role: Role) {
    if (left.current) return;
    left.current = true;
    const target = role === "customer" ? "/login/customer" : "/login/mechanic";
    window.setTimeout(() => {
      left.current = false;
    }, 600);
    if (reduced.current) {
      router.push(target);
      return;
    }
    setDragging(false);
    setDx(role === "customer" ? window.innerWidth : -window.innerWidth);
    window.setTimeout(() => router.push(target), 280);
  }

  function onPointerDown(event: React.PointerEvent<HTMLElement>) {
    if (left.current) return;
    const target = event.target;
    if (target instanceof Element && target.closest("a, button")) return;
    setRevealed(true);
    drag.current = true;
    origin.current = event.clientX;
    delta.current = 0;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: React.PointerEvent<HTMLElement>) {
    if (!drag.current) return;
    delta.current = event.clientX - origin.current;
    if (!reduced.current) setDx(delta.current);
  }

  function finishPointer() {
    if (!drag.current) return;
    drag.current = false;
    setDragging(false);
    const moved = delta.current;
    delta.current = 0;
    if (moved >= THRESHOLD) {
      go("customer");
      return;
    }
    if (moved <= -THRESHOLD) {
      go("mechanic");
      return;
    }
    setDx(0);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setRevealed(true);
        go("customer");
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setRevealed(true);
        go("mechanic");
      } else if (!event.metaKey && !event.ctrlKey && !event.altKey) {
        setRevealed(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main
      className="splash"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
    >
      <Streaks />
      <div
        className="splash-mark notranslate"
        translate="no"
        style={{
          transform: reduceMotion ? "translate3d(0, -50%, 0)" : `translate3d(${dx}px, -50%, 0)`,
          transition: dragging || reduceMotion ? "none" : "transform 280ms cubic-bezier(.2,.8,.2,1)",
        }}
      >
        <h1 className="wordmark">
          UNIQU<span>3</span>
        </h1>
        <p className="wordmark-sub">
          <span />
          MOBILE MECHANICS
          <span />
        </p>
      </div>

      <div className="splash-dock">
        {revealed ? (
          <>
            <p className="swipe-hint" data-testid="swipe-hint">
              {SWIPE_HINT}
            </p>
            <div className="bubbles">
              <button type="button" className="bubble" onClick={() => go("mechanic")}>
                Mechanic
              </button>
              <button type="button" className="bubble" onClick={() => go("customer")}>
                Customer
              </button>
            </div>
          </>
        ) : null}
        <a className="browse-link" href="/about">
          Browse without signing in
        </a>
        <p className="splash-legal">{LEGAL_FOOTER}</p>
      </div>
    </main>
  );
}
