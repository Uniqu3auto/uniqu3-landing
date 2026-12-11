const SOURCE_TOKEN = /^[a-z0-9][a-z0-9._-]{0,39}$/;

function cleanToken(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase().slice(0, 40);
  if (!SOURCE_TOKEN.test(value)) return null;
  if (/^[0-9.]+$/.test(value)) return null;
  return value;
}

export function referrerDomain(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const host = new URL(raw).hostname.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
    if (!host || host.length > 253) return null;
    if (/^[0-9.]+$/.test(host) || host.includes(":")) return null;
    if (!/^[a-z0-9.-]+$/.test(host)) return null;
    return host;
  } catch {
    return null;
  }
}

function hostIs(host: string, root: string): boolean {
  return host === root || host.endsWith(`.${root}`);
}

function sourceFromHost(host: string): string | null {
  if (
    hostIs(host, "instagram.com") ||
    host === "l.instagram.com" ||
    host === "instagr.am"
  ) {
    return "instagram";
  }
  if (
    hostIs(host, "facebook.com") ||
    host === "l.facebook.com" ||
    host === "lm.facebook.com" ||
    host === "m.facebook.com" ||
    hostIs(host, "fb.com")
  ) {
    return "facebook";
  }
  if (hostIs(host, "tiktok.com")) return "tiktok";
  if (
    hostIs(host, "google.com") ||
    /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)
  ) {
    return "google";
  }
  if (hostIs(host, "youtube.com") || host === "youtu.be") return "youtube";
  if (host === "localhost" || hostIs(host, "uniqu3auto.com")) return null;
  return cleanToken(host);
}

function sourceFromAgent(userAgent: string): string | null {
  if (userAgent.includes("Instagram")) return "instagram";
  if (userAgent.includes("FBAN") || userAgent.includes("FBAV")) return "facebook";
  if (userAgent.includes("musical_ly") || userAgent.includes("BytedanceWebview")) return "tiktok";
  return null;
}

export function visitSource(input: {
  search: string;
  referrer: string | null | undefined;
  userAgent: string;
}): { source: string; referrerDomain: string | null } {
  const domain = referrerDomain(input.referrer);
  const params = new URLSearchParams(input.search.startsWith("?") ? input.search.slice(1) : input.search);
  const override = cleanToken(params.get("utm_source")) ?? cleanToken(params.get("src"));
  if (override) return { source: override, referrerDomain: domain };

  const fromAgent = sourceFromAgent(input.userAgent || "");
  if (fromAgent) return { source: fromAgent, referrerDomain: domain };

  if (domain) {
    const fromHost = sourceFromHost(domain);
    if (fromHost) return { source: fromHost, referrerDomain: domain };
  }

  return { source: "direct", referrerDomain: domain };
}
