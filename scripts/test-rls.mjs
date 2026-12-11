import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pool = new pg.Pool({ host: "/var/run/postgresql", database: "uniqu3_mvp" });
let failed = 0;

function check(name, condition) {
  if (!condition) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`PASS ${name}`);
  }
}

async function asUser(userId, fn) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
    await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: userId, role: "authenticated" })]);
    await client.query("set local role authenticated");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    try { await client.query("rollback"); } catch { /* ignore */ }
    throw error;
  } finally {
    client.release();
  }
}

async function apply() {
  for (const file of [
    "scripts/prelude.sql",
    "supabase/migrations/20261211160000_profiles_and_areas.sql",
    "supabase/migrations/20261211160100_bookings.sql",
    "supabase/migrations/20261211160200_visits_and_stats.sql",
  ]) {
    await pool.query(readFileSync(join(root, file), "utf8"));
  }
  await pool.query(`
    truncate table
      public.bookings, public.zip_interest, public.page_visits, public.waitlist,
      public.profiles, public.click_baselines, public.service_areas,
      auth.local_mail, auth.flow_codes, auth.sessions, auth.users
    restart identity cascade
  `);
  await pool.query(readFileSync(join(root, "supabase/seed/click_baselines.sql"), "utf8"));
}

function assertNoLiveSeed() {
  const sql = [
    "supabase/migrations/20261211160000_profiles_and_areas.sql",
    "supabase/migrations/20261211160100_bookings.sql",
    "supabase/migrations/20261211160200_visits_and_stats.sql",
    "supabase/APPLY_ME.sql",
  ].map((file) => readFileSync(join(root, file), "utf8")).join("\n");
  check("migrations do not insert service areas", !/insert\s+into\s+(public\.)?service_areas/i.test(sql));
  check("seed note is tracked history", /Family and friends \(tracked\)/.test(readFileSync(join(root, "supabase/seed/click_baselines.sql"), "utf8")));
  check("seed does not say owner estimate", !/owner estimate/i.test(readFileSync(join(root, "supabase/seed/click_baselines.sql"), "utf8")));
}

async function main() {
  assertNoLiveSeed();
  await apply();
  const areas = await pool.query("select count(*)::int as n from public.service_areas");
  check("service areas start empty", areas.rows[0].n === 0);

  const baseline = await pool.query("select note, count from public.click_baselines where source = 'family_friends'");
  check("family and friends baseline is 100", baseline.rows[0]?.count === 100 && baseline.rows[0].note === "Family and friends (tracked)");

  const customer = await pool.query(
    `insert into auth.users (email, encrypted_password, raw_user_meta_data, email_confirmed_at)
     values ('cust-rls@example.com', 'x', '{"role":"customer","full_name":"Casey Customer","phone":"5550101234"}', now())
     returning id`,
  );
  const mechanic = await pool.query(
    `insert into auth.users (email, encrypted_password, raw_user_meta_data, email_confirmed_at)
     values ('mech-rls@example.com', 'x', '{"role":"mechanic","full_name":"Morgan Mechanic"}', now())
     returning id`,
  );
  const customerId = customer.rows[0].id;
  const mechanicId = mechanic.rows[0].id;
  const profile = await pool.query("select role, full_name from public.profiles where id = $1", [customerId]);
  check("signup trigger creates customer profile", profile.rows[0]?.role === "customer" && profile.rows[0].full_name === "Casey Customer");

  const status = await asUser(customerId, (client) => client.query(
    "select public.save_location($1,$2,$3,$4,$5,$6,$7,$8::text[]) as status",
    ["22030", "10 Main St", "", "Fairfax", "VA", false, null, null],
  ));
  check("missing zip is not available", status.rows[0].status === "not_available");
  const interest = await pool.query("select role, status_at_signup from public.zip_interest where user_id = $1", [customerId]);
  check("zip interest row saved", interest.rows[0]?.role === "customer" && interest.rows[0].status_at_signup === "not_available");

  let bookingBlocked = false;
  try {
    await asUser(customerId, (client) => client.query(
      "insert into public.bookings (customer_id, zip, note) values ($1, '22030', 'brakes')",
      [customerId],
    ));
  } catch (error) {
    bookingBlocked = error.code === "42501";
  }
  check("booking blocked outside a live zip", bookingBlocked);

  await pool.query("insert into public.service_areas (zip, status) values ('10001', 'live')");
  const other = await pool.query(
    `insert into auth.users (email, encrypted_password, raw_user_meta_data, email_confirmed_at)
     values ('live-rls@example.com', 'x', '{"role":"customer","full_name":"Live Tester"}', now()) returning id`,
  );
  const liveId = other.rows[0].id;
  await asUser(liveId, (client) => client.query(
    "select public.save_location($1,$2,$3,$4,$5,$6,$7,$8::text[])",
    ["10001", "1 Broadway", "", "New York", "NY", false, null, null],
  ));
  await asUser(liveId, (client) => client.query(
    "insert into public.bookings (customer_id, zip, note) values ($1, '10001', 'battery')",
    [liveId],
  ));
  const booked = await pool.query("select count(*)::int as n from public.bookings where customer_id = $1", [liveId]);
  check("booking allowed in a live zip", booked.rows[0].n === 1);
  await pool.query("delete from public.service_areas where zip = '10001'");
  await pool.query("delete from public.bookings where customer_id = $1", [liveId]);
  const left = await pool.query("select count(*)::int as n from public.service_areas");
  check("service areas empty after the live-zip check", left.rows[0].n === 0);

  let roleChangeBlocked = false;
  try {
    await asUser(customerId, (client) => client.query("update public.profiles set role = 'mechanic' where id = $1", [customerId]));
  } catch (error) {
    roleChangeBlocked = error.code === "42501" || /role cannot be changed/.test(error.message);
  }
  check("role cannot be changed by the account", roleChangeBlocked);

  const anon = await pool.connect();
  try {
    await anon.query("begin");
    await anon.query("set local role anon");
    await anon.query(
      "insert into public.page_visits (path, referrer_domain, visitor_id, source) values ('/', 'instagram.com', gen_random_uuid(), 'instagram')",
    );
    await anon.query("commit");
    check("anon can insert a page visit", true);
  } catch (error) {
    try { await anon.query("rollback"); } catch { /* ignore */ }
    check(`anon can insert a page visit (${error.message})`, false);
  } finally {
    anon.release();
  }

  async function asAnon(sql) {
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query("set local role anon");
      const result = await client.query(sql);
      await client.query("commit");
      return { result };
    } catch (error) {
      try { await client.query("rollback"); } catch { /* ignore */ }
      return { error };
    } finally {
      client.release();
    }
  }

  const denied = await asAnon("select * from public.page_visits");
  const beat = await asAnon("select id, ok from public.heartbeat");
  const baselineDenied = await asAnon("select * from public.click_baselines");
  check("anon cannot read page visits", denied.error?.code === "42501");
  check("anon can read heartbeat", beat.result?.rows[0]?.ok === true);
  check("anon cannot read baselines", baselineDenied.error?.code === "42501");

  let adminDenied = false;
  try {
    await asUser(customerId, (client) => client.query("select public.owner_stats()"));
  } catch (error) {
    adminDenied = error.code === "42501";
  }
  check("non-admin cannot read owner stats", adminDenied);

  await pool.query("update public.profiles set is_admin = true where id = $1", [customerId]);
  const stats = await asUser(customerId, (client) => client.query("select public.owner_stats() as stats"));
  const body = stats.rows[0].stats;
  const line = body.baselines.find((row) => row.source === "family_friends");
  check("admin stats include the tracked baseline", line?.note === "Family and friends (tracked)" && line.count === 100);
  check("combined total adds the baseline", Number(body.combined_total) === Number(body.counted_only) + 100);

  const leads = await asUser(customerId, (client) => client.query("select public.owner_leads() as leads"));
  check("admin leads include the customer", leads.rows[0].leads.some((row) => row.email === "cust-rls@example.com"));

  let mechanicBook = false;
  try {
    await asUser(mechanicId, (client) => client.query(
      "insert into public.bookings (customer_id, zip) values ($1, '22030')",
      [mechanicId],
    ));
  } catch {
    mechanicBook = true;
  }
  check("mechanic cannot insert a booking", mechanicBook);

  await pool.end();
  if (failed) {
    console.error(`${failed} failed`);
    process.exit(1);
  }
  console.log("RLS checks passed");
}

main().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
