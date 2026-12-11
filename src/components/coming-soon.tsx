import Link from "next/link";

export function ComingSoon({ title }: { title: string }) {
  return (
    <main className="mx-auto max-w-lg px-5 py-16 pb-28">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-ash">This part of UNIQU3 is not ready yet.</p>
      <Link href="/book" className="btn-gold mt-6">
        Book a mechanic
      </Link>
    </main>
  );
}
