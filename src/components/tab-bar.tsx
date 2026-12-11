"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/home", label: "Home", icon: "home" },
  { href: "/search", label: "Search", icon: "search" },
  { href: "/bookings", label: "Bookings", icon: "book" },
  { href: "/inbox", label: "Inbox", icon: "inbox" },
  { href: "/account", label: "Account", icon: "user" },
];

function Icon({ name }: { name: string }) {
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8 };
  if (name === "home") {
    return (
      <svg {...common} aria-hidden>
        <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
      </svg>
    );
  }
  if (name === "search") {
    return (
      <svg {...common} aria-hidden>
        <circle cx="11" cy="11" r="6" />
        <path d="m16 16 4 4" />
      </svg>
    );
  }
  if (name === "book") {
    return (
      <svg {...common} aria-hidden>
        <rect x="5" y="4" width="14" height="16" rx="2" />
        <path d="M8 9h8M8 13h6" />
      </svg>
    );
  }
  if (name === "inbox") {
    return (
      <svg {...common} aria-hidden>
        <path d="M4 6h16v12H4z" />
        <path d="m4 8 8 6 8-6" />
      </svg>
    );
  }
  return (
    <svg {...common} aria-hidden>
      <circle cx="12" cy="8" r="3" />
      <path d="M6 19c1.2-3 3.2-4.5 6-4.5S16.8 16 18 19" />
    </svg>
  );
}

export function TabBar() {
  const path = usePathname();
  if (path.startsWith("/book") || path.startsWith("/login") || path.startsWith("/signup") || path.startsWith("/legal") || path.startsWith("/mechanic") || path.startsWith("/preview")) {
    return null;
  }
  return (
    <nav className="fixed inset-x-4 bottom-3 z-40 flex justify-around rounded-full border border-gold/50 bg-white px-2 py-2 shadow-md md:hidden" aria-label="Main">
      {TABS.map((tab) => {
        const active = tab.href === "/home" ? path === "/home" || path === "/home/" : path.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-1 py-1 text-[10px] ${active ? "text-gold" : "text-ash"}`}
          >
            <Icon name={tab.icon} />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
