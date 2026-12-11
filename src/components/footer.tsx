import Link from "next/link";
import { LEGAL_NAME, LEGAL_REGION, TAGLINE } from "@/lib/brand";

const LINKS = [
  { href: "/book", label: "Book a mechanic" },
  { href: "/login", label: "Sign in" },
  { href: "/legal/privacy", label: "Privacy" },
  { href: "/legal/terms", label: "Terms" },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-gold/40 bg-white text-[#292b26]">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="notranslate text-lg font-semibold" translate="no">
            UNIQU<span className="text-gold">3</span>
          </p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ash">{TAGLINE}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">{LEGAL_NAME}</p>
          <p className="mt-1 text-ash">{LEGAL_REGION}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-ash">
            {LINKS.map((link, index) => (
              <span key={link.href} className="inline-flex items-center gap-2">
                {index > 0 ? <span className="text-gold" aria-hidden>·</span> : null}
                <Link href={link.href} className="text-[#292b26]">
                  {link.label}
                </Link>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-gold/20 px-5 py-4 text-center text-xs text-ash">
        Mobile service <span className="text-gold">·</span> We come to you <span className="text-gold">·</span> Book online
        <span className="mt-2 block">© {new Date().getFullYear()} {LEGAL_NAME}. {LEGAL_REGION}.</span>
      </div>
    </footer>
  );
}
