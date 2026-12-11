import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy — UNIQU3" };

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <a className="notranslate" translate="no" href="/home">Uniqu3</a>
      <h1>Privacy</h1>
      <p>
        UNIQU3 stores the name, email, phone number, and address you submit so the owner can see
        where people want service. If you check the updates box, that choice is stored too.
        Mechanic accounts can also store years of experience and the services they offer.
      </p>
      <p>
        Page views are counted without an account. Each browser keeps a random id in local storage.
        A view stores the page path, that random id, a short traffic source (such as instagram or
        direct), and the referring site&apos;s domain only. It does not store your IP address, the
        full referring link, or your name.
      </p>
      <p>
        Those rows are not public. Only an admin account can open the owner stats page. The marketing
        site does not show visit counts, lead lists, or baseline numbers.
      </p>
      <p>
        A Cloudflare Web Analytics beacon is also loaded. That measurement is Cloudflare&apos;s, separate
        from the UNIQU3 database, and it is not drawn on the page.
      </p>
      <p>This MVP does not sell personal information and does not take payment.</p>
    </main>
  );
}
