"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { diagnosticService, matchProblem } from "@/lib/problem-match";
import type { ServiceItem } from "@/lib/catalog";

type SpeechCtor = new () => {
  lang: string;
  start: () => void;
  onresult: ((event: { results: { 0: { 0: { transcript: string } } } }) => void) | null;
};

export function DescribeProblem() {
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<ServiceItem[] | null>(null);
  const [micReady, setMicReady] = useState(false);
  const [listening, setListening] = useState(false);
  const diagnostic = diagnosticService();

  useEffect(() => {
    const browser = window as Window & { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    setMicReady(Boolean(browser.SpeechRecognition || browser.webkitSpeechRecognition));
  }, []);

  function listen() {
    const browser = window as Window & { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const Ctor = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      setText(event.results[0][0].transcript);
      setListening(false);
    };
    setListening(true);
    recognition.start();
  }

  function findMatches(event: React.FormEvent) {
    event.preventDefault();
    setMatches(matchProblem(text));
  }

  function bookingHref(serviceId: string, serviceType?: string) {
    const params = new URLSearchParams({ fresh: "1", service: serviceId, concern: text });
    if (serviceType) params.set("serviceType", serviceType);
    return `/book?${params.toString()}`;
  }

  return (
    <main className="mx-auto max-w-xl px-5 py-8 pb-28">
      <p className="text-xs uppercase tracking-[0.18em] text-gold">Car problem</p>
      <h1 className="mt-2 text-3xl font-semibold text-[#292b26]">Just tell us the problem</h1>
      <p className="mt-3 text-sm leading-relaxed text-ash">
        This matches your words to services UNIQU3 already lists. It is not a diagnosis, and it does not use a paid service.
      </p>
      <form onSubmit={findMatches} className="mt-6 space-y-3" data-testid="describe-form">
        <label className="block text-sm font-medium text-[#292b26]">
          What is the car doing?
          <textarea
            className="textarea mt-2"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="my car makes a grinding noise when I brake"
            required
          />
        </label>
        {micReady ? (
          <button type="button" className="btn-ghost" onClick={listen}>
            {listening ? "Listening…" : "Use the mic"}
          </button>
        ) : null}
        <button className="btn-gold w-full" type="submit">
          Find a service
        </button>
      </form>
      {matches ? (
        <section className="mt-8" data-testid="suggestions">
          <h2 className="text-lg font-semibold">Closest services</h2>
          <p className="mt-1 text-sm text-ash">Tap one to continue the booking. You can still change it.</p>
          <div className="mt-4 space-y-3">
            {matches.map((service) => (
              <Link key={service.id} href={bookingHref(service.id)} className="block rounded-2xl border border-gold/40 bg-white p-4">
                <p className="font-semibold text-[#292b26]">{service.name}</p>
                <p className="mt-1 text-sm text-ash">{service.categoryName}</p>
              </Link>
            ))}
            {matches.length === 0 ? <p className="text-sm text-ash">No close name match. You can still send it for diagnosis.</p> : null}
            <Link href={bookingHref(diagnostic.id, "diagnostics")} className="block rounded-2xl border border-gold bg-white p-4">
              <p className="font-semibold text-[#292b26]">Not sure, send it to a mechanic for diagnosis</p>
              <p className="mt-1 text-sm text-ash">{diagnostic.name}</p>
            </Link>
          </div>
        </section>
      ) : null}
    </main>
  );
}
