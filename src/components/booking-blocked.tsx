import Link from "next/link";
import { wrongRoleMessage } from "@/lib/account-role";

export function BookingBlocked() {
  return (
    <main id="main" className="mx-auto max-w-lg px-5 py-16">
      <p className="notranslate text-sm font-semibold" translate="no">
        UNIQU<span className="text-gold">3</span>
      </p>
      <p className="mt-6 text-lg leading-relaxed" data-testid="role-message">
        {wrongRoleMessage("mechanic")}
      </p>
      <Link href="/home" className="btn-gold mt-8 inline-flex">
        Back home
      </Link>
    </main>
  );
}
