"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { visitSource } from "@/lib/source";
import { supabaseConfig } from "@/lib/supabase";

const VISITOR_KEY = "uniqu3.visitor";
const recent = new Map<string, number>();

function visitorId(): string {
  const existing = window.localStorage.getItem(VISITOR_KEY);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
  const created = crypto.randomUUID();
  window.localStorage.setItem(VISITOR_KEY, created);
  return created;
}

export function VisitLogger() {
  const pathname = usePathname();

  useEffect(() => {
    const config = supabaseConfig();
    if (!config || !pathname) return;
    const path = pathname.split("?")[0]?.split("#")[0] ?? "/";
    if (!path.startsWith("/") || path.includes("?") || path.length > 200) return;

    const now = Date.now();
    if (now - (recent.get(path) ?? 0) < 800) return;
    recent.set(path, now);

    const { source, referrerDomain } = visitSource({
      search: window.location.search,
      referrer: document.referrer,
      userAgent: navigator.userAgent,
    });

    const endpoint = `${config.url.replace(/\/+$/, "")}/rest/v1/page_visits`;
    void fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: config.key,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        path,
        referrer_domain: referrerDomain,
        visitor_id: visitorId(),
        source,
      }),
      cache: "no-store",
    }).catch(() => {
      /* A missed page view must not interrupt the page. */
    });
  }, [pathname]);

  return null;
}
