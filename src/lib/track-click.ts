import { supabaseConfig } from "@/lib/supabase";

const VISITOR_KEY = "uniqu3.visitor";

function visitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY);
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
    const created = crypto.randomUUID();
    window.localStorage.setItem(VISITOR_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * Records a button click in the same owner-only page_visits table the
 * visitor counter uses. The row's path is /click/<label> and its source is
 * the label (for example "browse_without_signin"), so the owner stats page
 * lists it under "by source". Visitors can insert but never read these rows.
 */
export function recordClick(label: string): void {
  if (typeof window === "undefined") return;
  const config = supabaseConfig();
  if (!config) return;
  if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(label)) return;
  const endpoint = `${config.url.replace(/\/+$/, "")}/rest/v1/page_visits`;
  void fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: config.key,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      path: `/click/${label}`,
      referrer_domain: null,
      visitor_id: visitorId(),
      source: label,
    }),
    cache: "no-store",
    keepalive: true,
  }).catch(() => {
    /* A missed click must not interrupt the page. */
  });
}
