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
  document.body.appendChild(script);
}

/** Picks a language in Google's hidden combo box, retrying until it exists. */
function applyLanguage(lang: string, attempt = 0) {
  const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
  if (!combo) {
    if (attempt < 40) window.setTimeout(() => applyLanguage(lang, attempt + 1), 250);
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
    const current = savedLang();
    setLang(current);
    if (current !== "en") {
      loadGoogleTranslate();
      applyLanguage(current);
    }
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
    loadGoogleTranslate();
    applyLanguage(code);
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
