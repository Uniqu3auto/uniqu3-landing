import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms — UNIQU3" };

export default function TermsPage() {
  return (
    <main className="legal-page">
      <a className="notranslate" translate="no" href="/home">Uniqu3</a>
      <h1>Terms</h1>
      <p>
        UNIQU3 is not taking repair jobs yet. Creating an account registers your interest and your
        location. It does not schedule a mechanic and it is not a contract for automotive work.
      </p>
      <p>
        Service can be requested only where a ZIP is marked live. No ZIP is live right now, so
        booking stays closed.
      </p>
      <p>Google, Apple, Yahoo, and phone sign-in are not available yet. Email and password are.</p>
    </main>
  );
}
