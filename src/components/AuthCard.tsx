import type { Role } from "@/lib/types";

export function AuthCard({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  return (
    <main className={role === "customer" ? "page-customer" : "page-mechanic"}>
      <section className="auth-card">{children}</section>
    </main>
  );
}

export function CardHeader({ role }: { role: Role }) {
  const other = role === "customer" ? "mechanic" : "customer";
  return (
    <div className="card-top">
      <a className="card-brand notranslate" translate="no" href="/home">
        Uniqu3
      </a>
      <a className="switch-role" href={`/login/${other}`}>
        Switch role
      </a>
    </div>
  );
}
