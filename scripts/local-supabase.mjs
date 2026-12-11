/**
 * Local stand-in for Supabase Auth + PostgREST, backed by Postgres RLS.
 * Bound to 127.0.0.1. Not deployed. The placeholder key is not a project secret.
 */
import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const scrypt = promisify(scryptCb);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 54321;
const API_KEY = "local-test-publishable-key";
const JWT_SECRET = "local-test-jwt-secret-not-for-production-use-32b";

const pool = new pg.Pool({ host: "/var/run/postgresql", database: "uniqu3_mvp" });

const TABLES = {
  profiles: {
    columns: ["id", "role", "full_name", "email", "phone", "street", "apt", "city", "state", "zip", "marketing_opt_in", "years_experience", "services", "is_admin", "created_at", "updated_at"],
    writable: ["full_name", "email", "phone", "street", "apt", "city", "state", "zip", "marketing_opt_in", "years_experience", "services"],
  },
  service_areas: { columns: ["zip", "status"], writable: [] },
  zip_interest: {
    columns: ["id", "user_id", "role", "zip", "status_at_signup", "created_at"],
    writable: ["user_id", "role", "zip", "status_at_signup"],
  },
  bookings: {
    columns: ["id", "customer_id", "zip", "note", "created_at"],
    writable: ["customer_id", "zip", "note"],
  },
  waitlist: {
    columns: ["id", "email", "role", "zip", "joined_at"],
    writable: ["email", "role", "zip"],
  },
  page_visits: {
    columns: ["id", "path", "referrer_domain", "visitor_id", "source", "created_at"],
    writable: ["path", "referrer_domain", "visitor_id", "source"],
  },
  heartbeat: { columns: ["id", "ok"], writable: [] },
};

const ARRAY_COLUMNS = new Set(["services"]);

function b64url(input) {
  return Buffer.from(input).toString("base64url");
}

function signJwt(payload) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const expected = createHmac("sha256", JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest("base64url");
  const actual = Buffer.from(parts[2]);
  const wanted = Buffer.from(expected);
  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString());
  } catch {
    return null;
  }
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("base64url");
  const hash = (await scrypt(password, salt, 32)).toString("base64url");
  return `scrypt$${salt}$${hash}`;
}

async function checkPassword(password, stored) {
  const [, salt, hash] = String(stored ?? "").split("$");
  if (!salt || !hash) return false;
  const actual = await scrypt(password, salt, 32);
  const expected = Buffer.from(hash, "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function userShape(row) {
  const now = new Date().toISOString();
  return {
    id: row.id,
    aud: "authenticated",
    role: "authenticated",
    email: row.email,
    email_confirmed_at: row.email_confirmed_at ?? now,
    phone: "",
    last_sign_in_at: now,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: row.raw_user_meta_data ?? {},
    identities: [{
      identity_id: row.id,
      id: row.id,
      user_id: row.id,
      identity_data: { email: row.email, sub: row.id },
      provider: "email",
      created_at: row.created_at ?? now,
      updated_at: row.updated_at ?? now,
    }],
    created_at: row.created_at ?? now,
    updated_at: row.updated_at ?? now,
  };
}

async function issueSession(user) {
  const refresh = randomBytes(32).toString("base64url");
  const { rows } = await pool.query(
    "insert into auth.sessions (user_id, refresh_token) values ($1, $2) returning id",
    [user.id, refresh],
  );
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const access = signJwt({
    aud: "authenticated",
    exp,
    iat: exp - 3600,
    sub: user.id,
    email: user.email,
    role: "authenticated",
    session_id: rows[0].id,
  });
  return {
    access_token: access,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    refresh_token: refresh,
    user: userShape(user),
  };
}

async function withRole(userId, fn) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    if (userId) {
      await client.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
      await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: userId, role: "authenticated" })]);
      await client.query("set local role authenticated");
    } else {
      await client.query("select set_config('request.jwt.claim.sub', '', true)");
      await client.query("select set_config('request.jwt.claims', '', true)");
      await client.query("set local role anon");
    }
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    try { await client.query("rollback"); } catch { /* already closed */ }
    throw error;
  } finally {
    client.release();
  }
}

function send(res, status, body, empty = false) {
  res.statusCode = status;
  const headers = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "content-type": "application/json",
  };
  if (empty) {
    res.writeHead(status, headers);
    res.end();
    return;
  }
  res.writeHead(status, headers);
  res.end(body === undefined ? "" : JSON.stringify(body));
}

function pgError(res, error) {
  const status = error.code === "42501" ? 403 : error.code === "23505" ? 409 : 400;
  send(res, status, {
    code: error.code ?? "error",
    message: error.message,
    details: error.detail ?? null,
    hint: error.hint ?? null,
  });
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  return JSON.parse(raw);
}

function quoteIdent(name) {
  if (!/^[a-z_]+$/.test(name)) throw new Error("bad column");
  return name;
}

function cast(column) {
  return ARRAY_COLUMNS.has(column) ? `$${0}::text[]`.replace("$0", "") : "";
}

async function userFromAuth(req) {
  const header = String(req.headers.authorization ?? "");
  const token = header.replace(/^Bearer\s+/i, "");
  if (!token || token === API_KEY || token.split(".").length !== 3) return null;
  const payload = verifyJwt(token);
  if (!payload?.sub || payload.role !== "authenticated") return null;
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
  const { rows } = await pool.query("select id from auth.sessions where id = $1 and user_id = $2", [payload.session_id, payload.sub]);
  if (!rows[0]) return null;
  return payload.sub;
}

function requireKey(req, res) {
  const key = req.headers.apikey || req.headers["x-api-key"];
  if (key !== API_KEY) {
    send(res, 401, { message: "Invalid API key" });
    return false;
  }
  return true;
}

async function handleRest(req, res, url, userId) {
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] !== "rest" || parts[1] !== "v1") return false;
  const prefer = String(req.headers.prefer ?? "");
  const accept = String(req.headers.accept ?? "");
  const asObject = accept.includes("application/vnd.pgrst.object+json");

  if (parts[2] === "rpc" && req.method === "POST") {
    const name = parts[3];
    const body = await readJson(req);
    try {
      const row = await withRole(userId, async (client) => {
        if (name === "save_location") {
          const result = await client.query(
            "select public.save_location($1,$2,$3,$4,$5,$6,$7,$8::text[]) as result",
            [body.p_zip, body.p_street ?? "", body.p_apt ?? "", body.p_city, body.p_state, Boolean(body.p_opt_in), body.p_years ?? null, body.p_services ?? null],
          );
          return result.rows[0].result;
        }
        if (name === "owner_stats") {
          const result = await client.query("select public.owner_stats() as result");
          return result.rows[0].result;
        }
        if (name === "owner_leads") {
          const result = await client.query("select public.owner_leads() as result");
          return result.rows[0].result;
        }
        throw Object.assign(new Error("Unknown function"), { code: "PGRST202" });
      });
      send(res, 200, row);
    } catch (error) {
      pgError(res, error);
    }
    return true;
  }

  const table = parts[2];
  const spec = TABLES[table];
  if (!spec) {
    send(res, 404, { message: "Unknown table" });
    return true;
  }

  try {
    if (req.method === "GET") {
      const selected = (url.searchParams.get("select") ?? "*").split(",").map((part) => part.trim());
      const columns = selected.includes("*") ? spec.columns : selected.map(quoteIdent);
      for (const column of columns) {
        if (!spec.columns.includes(column)) throw Object.assign(new Error("Unknown column"), { code: "42703" });
      }
      const filters = [];
      const values = [];
      for (const [key, value] of url.searchParams) {
        if (key === "select" || key === "limit" || key === "order") continue;
        if (!spec.columns.includes(key) || !value.startsWith("eq.")) {
          throw Object.assign(new Error("Unsupported filter"), { code: "PGRST100" });
        }
        values.push(value.slice(3));
        filters.push(`${quoteIdent(key)} = $${values.length}`);
      }
      const limit = Number(url.searchParams.get("limit") ?? 100);
      const sql = `select ${columns.join(", ")} from public.${table} ${filters.length ? `where ${filters.join(" and ")}` : ""} limit ${Number.isFinite(limit) ? Math.min(limit, 1000) : 100}`;
      const result = await withRole(userId, (client) => client.query(sql, values));
      if (asObject) {
        if (result.rows.length !== 1) {
          send(res, 406, {
            code: "PGRST116",
            message: "JSON object requested, multiple (or no) rows returned",
            details: `The result contains ${result.rows.length} rows`,
            hint: null,
          });
          return true;
        }
        send(res, 200, result.rows[0]);
        return true;
      }
      send(res, 200, result.rows);
      return true;
    }

    if (req.method === "POST") {
      const body = await readJson(req);
      const entries = Object.entries(body).filter(([key]) => spec.writable.includes(key));
      if (!entries.length) throw Object.assign(new Error("No columns"), { code: "PGRST102" });
      const columns = entries.map(([key]) => quoteIdent(key));
      const values = entries.map(([, value]) => value);
      const placeholders = columns.map((column, index) => `$${index + 1}${ARRAY_COLUMNS.has(column) ? "::text[]" : ""}`);
      const returning = prefer.includes("return=representation") ? ` returning ${spec.columns.join(", ")}` : "";
      const sql = `insert into public.${table} (${columns.join(", ")}) values (${placeholders.join(", ")})${returning}`;
      const result = await withRole(userId, (client) => client.query(sql, values));
      if (returning) send(res, 201, result.rows);
      else send(res, 201, undefined, true);
      return true;
    }

    if (req.method === "PATCH") {
      const body = await readJson(req);
      const entries = Object.entries(body).filter(([key]) => spec.writable.includes(key));
      if (!entries.length) throw Object.assign(new Error("No columns"), { code: "PGRST102" });
      const values = entries.map(([, value]) => value);
      const sets = entries.map(([key], index) => `${quoteIdent(key)} = $${index + 1}${ARRAY_COLUMNS.has(key) ? "::text[]" : ""}`);
      const filters = [];
      for (const [key, value] of url.searchParams) {
        if (!value.startsWith("eq.") || !spec.columns.includes(key)) continue;
        values.push(value.slice(3));
        filters.push(`${quoteIdent(key)} = $${values.length}`);
      }
      const returning = prefer.includes("return=representation") ? ` returning ${spec.columns.join(", ")}` : "";
      const sql = `update public.${table} set ${sets.join(", ")} ${filters.length ? `where ${filters.join(" and ")}` : ""}${returning}`;
      const result = await withRole(userId, (client) => client.query(sql, values));
      if (returning) send(res, 200, result.rows);
      else send(res, 204, undefined, true);
      return true;
    }
  } catch (error) {
    pgError(res, error);
    return true;
  }

  send(res, 405, { message: "Method not allowed" });
  return true;
}

async function handleAuth(req, res, url) {
  if (!url.pathname.startsWith("/auth/v1")) return false;
  if (url.pathname === "/auth/v1/health") {
    send(res, 200, { status: "ok" });
    return true;
  }
  if (!requireKey(req, res)) return true;
  const path = url.pathname.slice("/auth/v1".length);

  try {
    if (req.method === "POST" && path === "/signup") {
      const body = await readJson(req);
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");
      if (password.length < 8) {
        send(res, 422, { msg: "Password should be at least 8 characters", error: "weak_password", code: "weak_password" });
        return true;
      }
      const hashed = await hashPassword(password);
      try {
        const { rows } = await pool.query(
          `insert into auth.users (email, encrypted_password, raw_user_meta_data, email_confirmed_at)
           values ($1, $2, $3::jsonb, now())
           returning id, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at`,
          [email, hashed, JSON.stringify(body.data ?? {})],
        );
        send(res, 200, await issueSession(rows[0]));
      } catch (error) {
        if (error.code === "23505") {
          send(res, 422, { msg: "User already registered", error: "user_already_exists", code: "user_already_exists" });
          return true;
        }
        throw error;
      }
      return true;
    }

    if (req.method === "POST" && path === "/token" && url.searchParams.get("grant_type") === "password") {
      const body = await readJson(req);
      const email = String(body.email ?? "").trim().toLowerCase();
      const { rows } = await pool.query("select * from auth.users where email = $1", [email]);
      if (!rows[0] || !(await checkPassword(String(body.password ?? ""), rows[0].encrypted_password))) {
        send(res, 400, { msg: "Invalid login credentials", error: "invalid_grant", error_description: "Invalid login credentials" });
        return true;
      }
      send(res, 200, await issueSession(rows[0]));
      return true;
    }

    if (req.method === "POST" && path === "/token" && url.searchParams.get("grant_type") === "refresh_token") {
      const body = await readJson(req);
      const { rows } = await pool.query(
        `select u.* from auth.sessions s join auth.users u on u.id = s.user_id where s.refresh_token = $1`,
        [body.refresh_token],
      );
      if (!rows[0]) {
        send(res, 400, { msg: "Invalid refresh token", error: "invalid_grant" });
        return true;
      }
      await pool.query("delete from auth.sessions where refresh_token = $1", [body.refresh_token]);
      send(res, 200, await issueSession(rows[0]));
      return true;
    }

    if (req.method === "POST" && path === "/token" && url.searchParams.get("grant_type") === "pkce") {
      const body = await readJson(req);
      const { rows } = await pool.query("select * from auth.flow_codes where code = $1", [body.auth_code]);
      const flow = rows[0];
      const challenge = createHash("sha256").update(String(body.code_verifier ?? "")).digest("base64url");
      if (!flow || (flow.code_challenge && flow.code_challenge !== challenge)) {
        send(res, 400, { msg: "Invalid code", error: "invalid_grant" });
        return true;
      }
      await pool.query("delete from auth.flow_codes where code = $1", [flow.code]);
      const user = await pool.query("select * from auth.users where id = $1", [flow.user_id]);
      send(res, 200, await issueSession(user.rows[0]));
      return true;
    }

    if (req.method === "POST" && path === "/recover") {
      const body = await readJson(req);
      const email = String(body.email ?? "").trim().toLowerCase();
      const redirect = url.searchParams.get("redirect_to");
      const { rows } = await pool.query("select id from auth.users where email = $1", [email]);
      if (rows[0] && redirect) {
        const code = randomBytes(24).toString("base64url");
        await pool.query(
          "insert into auth.flow_codes (code, user_id, code_challenge) values ($1, $2, $3)",
          [code, rows[0].id, body.code_challenge ?? null],
        );
        const link = new URL(redirect);
        link.searchParams.set("code", code);
        await pool.query("insert into auth.local_mail (email, link) values ($1, $2)", [email, link.toString()]);
      }
      send(res, 200, {});
      return true;
    }

    if (req.method === "POST" && path === "/logout") {
      const userId = await userFromAuth(req);
      if (userId) await pool.query("delete from auth.sessions where user_id = $1", [userId]);
      send(res, 204, undefined, true);
      return true;
    }

    if (path === "/user" && (req.method === "GET" || req.method === "PUT")) {
      const userId = await userFromAuth(req);
      if (!userId) {
        send(res, 401, { msg: "Missing session", error: "session_not_found" });
        return true;
      }
      if (req.method === "PUT") {
        const body = await readJson(req);
        if (body.password) {
          if (String(body.password).length < 8) {
            send(res, 422, { msg: "Password should be at least 8 characters", code: "weak_password" });
            return true;
          }
          await pool.query("update auth.users set encrypted_password = $2, updated_at = now() where id = $1", [userId, await hashPassword(String(body.password))]);
        }
        if (body.email) {
          const email = String(body.email).trim().toLowerCase();
          await pool.query("update auth.users set email = $2, updated_at = now() where id = $1", [userId, email]);
          await pool.query("update public.profiles set email = $2 where id = $1", [userId, email]);
        }
      }
      const { rows } = await pool.query("select * from auth.users where id = $1", [userId]);
      send(res, 200, userShape(rows[0]));
      return true;
    }
  } catch (error) {
    pgError(res, error);
    return true;
  }

  send(res, 404, { message: "Not found" });
  return true;
}

async function applySql() {
  const files = [
    "scripts/prelude.sql",
    "supabase/migrations/20261211160000_profiles_and_areas.sql",
    "supabase/migrations/20261211160100_bookings.sql",
    "supabase/migrations/20261211160200_visits_and_stats.sql",
  ];
  for (const file of files) {
    await pool.query(readFileSync(join(root, file), "utf8"));
  }
  await pool.query(`
    truncate table
      public.bookings,
      public.zip_interest,
      public.page_visits,
      public.waitlist,
      public.profiles,
      public.click_baselines,
      public.service_areas,
      auth.local_mail,
      auth.flow_codes,
      auth.sessions,
      auth.users
    restart identity cascade
  `);
  await pool.query(readFileSync(join(root, "supabase/seed/click_baselines.sql"), "utf8"));
}

const server = createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    send(res, 204, undefined, true);
    return;
  }
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  try {
    if (url.pathname === "/test/mailbox" && req.headers["x-local-test"] === "1") {
      const { rows } = await pool.query(
        "select link, created_at from auth.local_mail where email = $1 order by created_at desc limit 5",
        [url.searchParams.get("email") ?? ""],
      );
      send(res, 200, { links: rows.map((row) => row.link) });
      return;
    }
    if (await handleAuth(req, res, url)) return;
    if (url.pathname.startsWith("/rest/v1")) {
      if (!requireKey(req, res)) return;
      const userId = await userFromAuth(req);
      if (await handleRest(req, res, url, userId)) return;
    }
    send(res, 404, { message: "Not found" });
  } catch (error) {
    send(res, 500, { message: error.message });
  }
});

await applySql();
server.listen(PORT, "127.0.0.1", () => {
  console.log(`local supabase listening on ${PORT}`);
});
