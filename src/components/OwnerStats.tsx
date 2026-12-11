"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

type SourceRow = { source: string; visits: number; unique_visitors: number };
type Period = { visits: number; unique_visitors: number; by_source: SourceRow[] };
type Baseline = { source: string; count: number; as_of: string; note: string };
type Lead = {
  full_name: string | null;
  role: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  created_at: string;
  marketing_opt_in: boolean;
};
type IntlRow = { country_code: string; country: string; count: number; signed_in: number };
type Stats = {
  periods: { today: Period; last_7_days: Period; last_30_days: Period; all_time: Period };
  signups_by_role: { role: string; count: number }[];
  zip_interest: { zip: string; status: string; count: number }[];
  leads_by_zip: { zip: string; count: number }[];
  leads_by_city: { city: string; state: string; count: number }[];
  leads_by_state: { state: string; count: number }[];
  baselines: Baseline[];
  counted_only: number;
  baseline_total: number;
  combined_total: number;
};

const PERIODS: [keyof Stats["periods"], string][] = [
  ["today", "Today"],
  ["last_7_days", "Last 7 days"],
  ["last_30_days", "Last 30 days"],
  ["all_time", "All time"],
];

function csvCell(value: string | number | boolean | null | undefined): string {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function OwnerStats() {
  const router = useRouter();
  const { status, session, profile } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [intl, setIntl] = useState<IntlRow[] | null>(null);
  const [intlReady, setIntlReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "ready") return;
    if (!session) {
      router.replace("/login/customer");
      return;
    }
    if (!profile?.is_admin) {
      setError("This page is only for the UNIQU3 owner.");
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setError("Account service isn't configured for this build.");
      return;
    }
    void (async () => {
      const [{ data, error: statsError }, { data: leadData, error: leadError }] = await Promise.all([
        supabase.rpc("owner_stats"),
        supabase.rpc("owner_leads"),
      ]);
      if (statsError || leadError) {
        setError("This page is only for the UNIQU3 owner.");
        return;
      }
      setStats(data as Stats);
      setLeads((leadData as Lead[]) ?? []);
      const { data: intlData, error: intlError } = await supabase.rpc("owner_international_interest");
      setIntlReady(!intlError);
      setIntl(intlError ? [] : ((intlData as IntlRow[]) ?? []));
    })();
  }, [status, session, profile, router]);

  function downloadCsv() {
    if (!leads) return;
    const header = ["name", "role", "phone", "email", "city", "state", "ZIP", "date", "opted-in"];
    const lines = [
      header.join(","),
      ...leads.map((lead) => [
        lead.full_name,
        lead.role,
        lead.phone,
        lead.email,
        lead.city,
        lead.state,
        lead.zip,
        lead.created_at?.slice(0, 10) ?? "",
        lead.marketing_opt_in ? "yes" : "no",
      ].map(csvCell).join(",")),
    ];
    if (intl && intl.length > 0) {
      lines.push("", ["international country", "country code", "entries", "signed-in entries"].join(","));
      for (const row of intl) {
        lines.push([row.country, row.country_code, row.count, row.signed_in].map(csvCell).join(","));
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "uniqu3-leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="page-owner">
      <p className="role-label">Owner</p>
      <h1>Stats</h1>
      {status === "loading" ? <p>Loading…</p> : null}
      {error ? <p className="lede" data-testid="owner-denied">{error}</p> : null}
      {stats ? (
        <>
          <section>
            <h2>Totals</h2>
            <table>
              <tbody>
                <tr>
                  <th>Counted on this site</th>
                  <td data-testid="counted-only">{stats.counted_only}</td>
                </tr>
                <tr>
                  <th>Tracked history</th>
                  <td data-testid="baseline-total">{stats.baseline_total}</td>
                </tr>
                <tr>
                  <th>Combined total</th>
                  <td data-testid="combined-total">{stats.combined_total}</td>
                </tr>
              </tbody>
            </table>
          </section>
          <section>
            <h2>Tracked history</h2>
            <div className="stat-scroll">
              <table>
                <thead>
                  <tr><th>Line</th><th>Count</th><th>As of</th></tr>
                </thead>
                <tbody>
                  {stats.baselines.map((row) => (
                    <tr key={row.source}>
                      <td>{row.note}</td>
                      <td>{row.count}</td>
                      <td>{String(row.as_of).slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {PERIODS.map(([key, label]) => {
            const period = stats.periods[key];
            return (
              <section key={key}>
                <h2>{label}</h2>
                <p>{period.visits} visits · {period.unique_visitors} unique visitors</p>
                <div className="stat-scroll">
                  <table>
                    <thead>
                      <tr><th>Source</th><th>Visits</th><th>Unique</th></tr>
                    </thead>
                    <tbody>
                      {period.by_source.length === 0 ? (
                        <tr><td colSpan={3}>No counted visits in this period.</td></tr>
                      ) : period.by_source.map((row) => (
                        <tr key={row.source}>
                          <td>{row.source}</td>
                          <td>{row.visits}</td>
                          <td>{row.unique_visitors}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
          <section>
            <h2>Sign-ups by role</h2>
            <CountTable rows={stats.signups_by_role.map((row) => [row.role, row.count])} />
          </section>
          <section>
            <h2>ZIP interest</h2>
            <div className="stat-scroll">
              <table>
                <thead><tr><th>ZIP</th><th>Status</th><th>Submissions</th></tr></thead>
                <tbody>
                  {stats.zip_interest.map((row) => (
                    <tr key={`${row.zip}-${row.status}`}><td>{row.zip}</td><td>{row.status}</td><td>{row.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <h2>Interest from other countries</h2>
            {!intlReady ? (
              <p className="lede">Not set up yet.</p>
            ) : intl && intl.length > 0 ? (
              <div className="stat-scroll">
                <table data-testid="intl-table">
                  <thead><tr><th>Country</th><th>Entries</th><th>Signed in</th></tr></thead>
                  <tbody>
                    {intl.map((row) => (
                      <tr key={row.country_code}><td>{row.country}</td><td>{row.count}</td><td>{row.signed_in}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="lede">0</p>
            )}
          </section>
          <section>
            <h2>Leads by ZIP</h2>
            <CountTable rows={stats.leads_by_zip.map((row) => [row.zip, row.count])} />
          </section>
          <section>
            <h2>Leads by city</h2>
            <CountTable rows={stats.leads_by_city.map((row) => [`${row.city}, ${row.state}`, row.count])} />
          </section>
          <section>
            <h2>Leads by state</h2>
            <CountTable rows={stats.leads_by_state.map((row) => [row.state, row.count])} />
          </section>
        </>
      ) : null}
      {leads ? (
        <section>
          <h2>Leads</h2>
          <button type="button" className="btn-gold" onClick={downloadCsv}>Download CSV</button>
          <div className="stat-scroll">
            <table data-testid="leads-table">
              <thead>
                <tr>
                  <th>Name</th><th>Role</th><th>Phone</th><th>Email</th>
                  <th>City</th><th>State</th><th>ZIP</th><th>Date</th><th>Opted in</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={`${lead.email}-${lead.created_at}`}>
                    <td>{lead.full_name}</td>
                    <td>{lead.role}</td>
                    <td>{lead.phone}</td>
                    <td>{lead.email}</td>
                    <td>{lead.city}</td>
                    <td>{lead.state}</td>
                    <td>{lead.zip}</td>
                    <td>{lead.created_at?.slice(0, 10)}</td>
                    <td>{lead.marketing_opt_in ? "yes" : "no"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </main>
  );
}

function CountTable({ rows }: { rows: [string, number][] }) {
  return (
    <table>
      <tbody>
        {rows.length === 0 ? <tr><td>None yet.</td></tr> : rows.map(([label, count]) => (
          <tr key={label}><th>{label}</th><td>{count}</td></tr>
        ))}
      </tbody>
    </table>
  );
}
