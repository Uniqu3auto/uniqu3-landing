"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const LANG_KEY = "uniqu3.lang";

const LANGUAGES: { code: string; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español (Spanish)" },
  { code: "zh-CN", label: "中文 (Chinese)" },
  { code: "tl", label: "Tagalog" },
  { code: "vi", label: "Tiếng Việt (Vietnamese)" },
  { code: "ar", label: "العربية (Arabic)" },
  { code: "fr", label: "Français (French)" },
  { code: "ko", label: "한국어 (Korean)" },
];

declare global {
  interface Window {
    google?: { translate?: { TranslateElement?: new (options: Record<string, unknown>, id: string) => unknown } };
    uniqu3TranslateInit?: () => void;
  }
}

function readCookieLang(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (!match) return null;
  const parts = decodeURIComponent(match[1]).split("/");
  return parts[2] || null;
}

function writeCookie(lang: string) {
  const host = window.location.hostname;
  const value = lang === "en" ? "" : `/en/${lang}`;
  const expires = lang === "en" ? "expires=Thu, 01 Jan 1970 00:00:00 GMT" : "expires=Fri, 31 Dec 2038 23:59:59 GMT";
  document.cookie = `googtrans=${value}; path=/; ${expires}`;
  if (host.includes(".")) document.cookie = `googtrans=${value}; path=/; domain=.${host}; ${expires}`;
}

function savedLang(): string {
  try {
    const stored = window.localStorage.getItem(LANG_KEY);
    if (stored) return stored;
  } catch {
    /* ignore */
  }
  return readCookieLang() ?? "en";
}


let currentLang = "en";
let sweeping = false;
let sweepTimer: number | null = null;

function isTranslated(node: Node): boolean {
  const el = node.parentElement;
  return !!el && !!el.closest("font");
}

function skipNode(node: Node): boolean {
  const el = node.parentElement;
  if (!el) return true;
  if (el.closest('.notranslate,[translate="no"],.translate-widget,.uniqu3-attr-source,script,style,noscript')) return true;
  if (el.closest('[id^="goog-gt-"],[class*="goog-tooltip"],[class*="VIpgJd"]')) return true;
  if (el.closest("select")) return true;
  return false;
}

/** Text nodes that still need translating (not yet wrapped by Google). */
function pendingTextNodes(): Text[] {
  const out: Text[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const t = n.textContent?.trim() ?? "";
    if (t.length < 2 || !/\p{L}/u.test(t)) continue;
    if (skipNode(n) || isTranslated(n)) continue;
    out.push(n as Text);
  }
  return out;
}

function pendingAttributes(): Element[] {
  return [...document.querySelectorAll("[placeholder],[aria-label],[alt],[title]")].filter((el) => {
    if (el.closest('.notranslate,[translate="no"],.translate-widget,.uniqu3-attr-source')) return false;
    if (el.closest('[id^="goog-gt-"],[class*="goog-"],[class*="VIpgJd"]')) return false;
    return !el.hasAttribute("data-uniqu3-attr-translated");
  });
}

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** Waits until check() is true, polling every 150 ms, up to maxMs. */
async function waitFor(check: () => boolean, maxMs: number, minMs = 0) {
  const start = Date.now();
  await sleep(minMs);
  while (!check() && Date.now() - start < maxMs) await sleep(150);
}

function setCombo(combo: HTMLSelectElement, value: string) {
  combo.value = value;
  combo.dispatchEvent(new Event("change"));
}

let widgetFailed = false;
let flipCount = 0;
let lastFlipAt = 0;
let onWidgetFailed: (() => void) | null = null;

function markWidgetFailed() {
  if (widgetFailed) return;
  widgetFailed = true;
  if (sweepTimer !== null) {
    window.clearTimeout(sweepTimer);
    sweepTimer = null;
  }
  onWidgetFailed?.();
}

/** If Google's widget has not appeared ~5 s after it was requested, give up quietly. */
function watchWidget(startedAt = Date.now()) {
  if (widgetFailed) return;
  if (document.querySelector(".goog-te-combo")) return;
  if (Date.now() - startedAt >= 5000) {
    markWidgetFailed();
    return;
  }
  window.setTimeout(() => watchWidget(startedAt), 250);
}

/**
 * Google Translate only translates content near the screen, and it can skip
 * placeholder / aria-label / alt / title attributes and text added after its
 * first pass. This finishes the job without ever hiding the page:
 *  - Attributes are copied into hidden text that Google translates, then
 *    copied back.
 *  - If text is still untranslated, switching to another language and back
 *    makes Google translate the whole page again, including off-screen and
 *    newly added text. The page stays visible the whole time.
 */
async function translateEverything() {
  if (currentLang === "en" || sweeping || widgetFailed) return;
  const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
  if (!combo) return;
  const pending = pendingTextNodes();
  const attrs = pendingAttributes();
  if (pending.length === 0 && attrs.length === 0) {
    keepTitle();
    return;
  }
  sweeping = true;
  const holders: { el: Element; attr: string; span: HTMLSpanElement }[] = [];
  const done = () => pendingTextNodes().length === 0 && holders.every((h) => !!h.span.querySelector("font"));
  try {
    for (const el of attrs) {
      for (const attr of ["placeholder", "aria-label", "alt", "title"]) {
        const v = el.getAttribute(attr);
        if (!v || !/\p{L}/u.test(v)) continue;
        const span = document.createElement("span");
        span.className = "uniqu3-attr-source";
        span.setAttribute("aria-hidden", "true");
        span.textContent = v;
        document.body.appendChild(span);
        holders.push({ el, attr, span });
      }
      el.setAttribute("data-uniqu3-attr-translated", "1");
    }
    // Give Google's normal pass a moment before stepping in.
    await waitFor(done, 1500, 400);
    // Only re-translate the page when visible text is still untranslated.
    // Attributes alone (for example an image with an empty alt) are not worth
    // flashing the page through another language.
    // Flip at most twice per page, and never twice within 15 s, so a page
    // whose text Google leaves alone cannot keep switching languages.
    const flipAllowed = flipCount < 2 && Date.now() - lastFlipAt > 15000;
    if (pendingTextNodes().length > 0 && currentLang !== "en" && flipAllowed) {
      flipCount++;
      lastFlipAt = Date.now();
      const other = currentLang === "fr" ? "es" : "fr";
      setCombo(combo, other);
      await sleep(700);
      if (currentLang !== "en") setCombo(combo, currentLang);
      await waitFor(done, 4000, 600);
    }
    // Never leave the page in the helper language.
    if (currentLang !== "en" && combo.value !== currentLang) setCombo(combo, currentLang);
    await sleep(150);
    for (const h of holders) {
      const translated = h.span.textContent?.trim();
      if (translated) h.el.setAttribute(h.attr, translated);
      h.span.remove();
    }
  } finally {
    sweeping = false;
    keepTitle();
  }
}

/**
 * The browser tab title "UNIQU3 — Mobile Mechanics" carries the tagline, so it
 * stays in English. Other titles may be translated by Google.
 */
const TAGLINE_TITLE = "UNIQU3 — Mobile Mechanics";
const TAGLINE_TITLE_PATHS = new Set([
  "/",
  "/404",
  "/account",
  "/book",
  "/book/confirmation",
  "/bookings",
  "/browse/categories",
  "/browse/mobile",
  "/browse/popular",
  "/browse/quick",
  "/browse/road-trip",
  "/browse/winter",
  "/describe",
  "/inbox",
  "/legal/privacy",
  "/legal/terms",
  "/login",
  "/preview/on-the-way",
  "/search",
]);
function keepTitle() {
  if (currentLang === "en") return;
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (TAGLINE_TITLE_PATHS.has(path) && document.title !== TAGLINE_TITLE) document.title = TAGLINE_TITLE;
  // The /home tab title is just the brand, which Google can transliterate (中文 "优尼克3").
  if (path === "/home" && document.title !== "UNIQU3") document.title = "UNIQU3";
}

function scheduleTranslateAll(delay = 800) {
  if (currentLang === "en" || widgetFailed) return;
  if (sweepTimer !== null) window.clearTimeout(sweepTimer);
  sweepTimer = window.setTimeout(() => {
    sweepTimer = null;
    void translateEverything();
  }, delay);
}

let scriptRequested = false;

function loadGoogleTranslate() {
  if (scriptRequested || typeof window === "undefined") return;
  scriptRequested = true;
  window.uniqu3TranslateInit = () => {
    const Element = window.google?.translate?.TranslateElement;
    if (!Element) return;
    new Element({ pageLanguage: "en", autoDisplay: false }, "uniqu3-google-translate");
  };
  const script = document.createElement("script");
  script.src = "https://translate.google.com/translate_a/element.js?cb=uniqu3TranslateInit";
  script.async = true;
  script.onerror = () => {
    // Allow a later tap on a language to try loading the widget again.
    scriptRequested = false;
    script.remove();
    markWidgetFailed();
  };
  document.body.appendChild(script);
  watchWidget();
}

/** Picks a language in Google's hidden combo box, retrying until it exists. */
function applyLanguage(lang: string, attempt = 0) {
  const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
  if (!combo) {
    if (attempt < 120) window.setTimeout(() => applyLanguage(lang, attempt + 1), 250);
    return;
  }
  const target = lang === "en" ? "" : lang;
  if (combo.value !== target) {
    combo.value = target;
    combo.dispatchEvent(new Event("change"));
  }
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.6 2.7 3.8 5.7 3.8 9s-1.2 6.3-3.8 9c-2.6-2.7-3.8-5.7-3.8-9S9.4 5.7 12 3z" />
    </svg>
  );
}

export function TranslateButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState("en");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    currentLang = lang;
  }, [lang]);

  // Translate off-screen text, attributes, and text added later (results, errors, route changes).
  useEffect(() => {
    if (lang === "en") return;
    scheduleTranslateAll(1500);
    const observer = new MutationObserver((records) => {
      if (sweeping) return;
      const relevant = records.some((r) => {
        const t = r.target instanceof Element ? r.target : r.target.parentElement;
        return !t || !t.closest(".translate-widget,.uniqu3-attr-source");
      });
      if (relevant) scheduleTranslateAll(900);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [lang, pathname]);

  useEffect(() => {
    const current = savedLang();
    setLang(current);
    if (current !== "en") {
      // If Google's widget fails or never shows up, keep the page in English
      // and show EN on the button. The saved choice is kept for later visits.
      onWidgetFailed = () => setLang("en");
      loadGoogleTranslate();
      applyLanguage(current);
    }
    return () => {
      onWidgetFailed = null;
    };
  }, []);

  // Client-side page changes bring in new English text; translate it again.
  useEffect(() => {
    if (lang === "en") return;
    const timer = window.setTimeout(() => applyLanguage(lang), 400);
    return () => window.clearTimeout(timer);
  }, [pathname, lang]);

  useEffect(() => {
    if (!open) return;
    function onDown(event: PointerEvent) {
      if (root.current && event.target instanceof Node && !root.current.contains(event.target)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(code: string) {
    setOpen(false);
    if (code === lang) return;
    try {
      window.localStorage.setItem(LANG_KEY, code);
    } catch {
      /* ignore */
    }
    writeCookie(code);
    if (code === "en") {
      // Restoring the original English needs a reload.
      window.location.reload();
      return;
    }
    setLang(code);
    widgetFailed = false;
    onWidgetFailed = () => setLang("en");
    loadGoogleTranslate();
    applyLanguage(code);
    if (scriptRequested && !document.querySelector(".goog-te-combo")) watchWidget();
  }

  const onSplash = pathname === "/" || pathname === "/login" || pathname === "/login/";

  return (
    <div
      ref={root}
      className={`translate-widget notranslate${onSplash ? " translate-on-splash" : ""}`}
      translate="no"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div id="uniqu3-google-translate" aria-hidden="true" />
      {open ? (
        <ul className="translate-menu" role="listbox" aria-label="Language" data-testid="translate-menu">
          {LANGUAGES.map((item) => (
            <li key={item.code}>
              <button
                type="button"
                role="option"
                aria-selected={item.code === lang}
                lang={item.code}
                className={item.code === lang ? "is-active" : ""}
                onClick={() => choose(item.code)}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        className="translate-button"
        aria-label="Translate / Language"
        aria-expanded={open}
        data-testid="translate-button"
        onClick={() => {
          loadGoogleTranslate();
          setOpen((value) => !value);
        }}
      >
        <GlobeIcon />
        <span>{lang === "en" ? "EN" : lang.split("-")[0].toUpperCase()}</span>
      </button>
    </div>
  );
}
