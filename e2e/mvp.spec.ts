import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";
import pg from "pg";

import { NOT_AVAILABLE_BODY, NOT_AVAILABLE_TITLE, SWIPE_HINT } from "../src/lib/copy";
import { visitSource } from "../src/lib/source";

const artifacts = "/opt/cursor/artifacts";
const pool = new pg.Pool({ host: "/var/run/postgresql", database: "uniqu3_mvp" });

function person(role: string) {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  return {
    role,
    name: role === "customer" ? "Casey Customer" : "Morgan Mechanic",
    phone: "5550101234",
    email: `${role}-${stamp}@example.com`,
    password: "correct-horse-1",
  };
}

async function shot(page: Page, name: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${artifacts}/${name}-viewport.png` });
  await page.screenshot({ path: `${artifacts}/${name}.png`, fullPage: true });
}

async function reveal(page: Page) {
  await page.locator("main.splash").click({ position: { x: 180, y: 220 } });
}

test.beforeAll(() => {
  expect(visitSource({ search: "?src=instagram", referrer: "https://google.com", userAgent: "Mozilla" }).source).toBe("instagram");
  expect(visitSource({ search: "", referrer: "https://l.instagram.com/p/abc?user=secret", userAgent: "Mozilla" }).source).toBe("instagram");
  expect(visitSource({ search: "", referrer: null, userAgent: "FBAN" }).source).toBe("facebook");
  expect(visitSource({ search: "", referrer: null, userAgent: "musical_ly" }).source).toBe("tiktok");
  expect(visitSource({ search: "?src=a@b.com", referrer: null, userAgent: "Mozilla" }).source).toBe("direct");
  expect(visitSource({ search: "", referrer: null, userAgent: "Mozilla" }).source).toBe("direct");
});

test.afterAll(async () => {
  await pool.end();
});

test("splash hides the swipe line until the first touch", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("img", { name: "UNIQU3 Mobile Mechanics" })).toBeVisible();
  await expect(page.getByText("Browse without signing in")).toBeVisible();
  await expect(page.getByText("© 2026 Uniqu3 Auto. All Rights Reserved.")).toBeVisible();
  await expect(page.getByTestId("swipe-hint")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mechanic" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Customer" })).toHaveCount(0);
  await shot(page, "splash-before-touch-390");

  await reveal(page);
  await expect(page.getByTestId("swipe-hint")).toHaveText(SWIPE_HINT);
  await expect(page.getByRole("button", { name: "Mechanic" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Customer" })).toBeVisible();
  await shot(page, "splash-after-touch-390");

  await page.setViewportSize({ width: 320, height: 700 });
  const fits = await page.getByTestId("swipe-hint").evaluate((element) => {
    const rects = element.getClientRects();
    return rects.length === 1 && element.scrollWidth <= element.clientWidth + 1;
  });
  expect(fits).toBe(true);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  expect(overflow).toBe(true);
  await page.screenshot({ path: `${artifacts}/splash-after-touch-320.png` });

  await page.goto("/login");
  await expect(page.getByTestId("swipe-hint")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "UNIQU3 Mobile Mechanics" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("button", { name: "Browse without signing in" }).click();
  await expect(page).toHaveURL(/\/home\/?$/);
});

test("swipe, arrows, and bubbles open the matching sign-in", async ({ page }) => {
  await page.goto("/");
  const box = await page.locator("main.splash").boundingBox();
  if (!box) throw new Error("splash missing");
  const y = box.y + 220;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 48, y, { steps: 6 });
  await shot(page, "splash-mid-swipe-390");
  await page.mouse.up();
  await expect(page).toHaveURL(/http:\/\/127\.0\.0\.1:3000\/?$/);

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 140, y, { steps: 8 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/login\/customer/);

  await page.goto("/");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 140, y, { steps: 8 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/login\/mechanic/);

  await page.goto("/");
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\/login\/customer/);
  await page.goto("/");
  await page.keyboard.press("ArrowLeft");
  await expect(page).toHaveURL(/\/login\/mechanic/);

  await page.goto("/");
  await reveal(page);
  await page.getByRole("button", { name: "Customer" }).click();
  await expect(page).toHaveURL(/\/login\/customer/);
  await page.goto("/");
  await reveal(page);
  await page.getByRole("button", { name: "Mechanic" }).click();
  await expect(page).toHaveURL(/\/login\/mechanic/);
});

test("reduced motion still navigates on a swipe", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const box = await page.locator("main.splash").boundingBox();
  if (!box) throw new Error("splash missing");
  const y = box.y + 220;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 140, y, { steps: 4 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/login\/customer/);
});

test("sign-in keeps the provider buttons and explains they are not ready", async ({ page }) => {
  await page.goto("/login/customer");
  await expect(page.getByText("Uniqu3", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Switch role" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show password" })).toBeVisible();
  await expect(page.getByRole("button", { name: "New here? Create account" })).toBeVisible();
  for (const label of ["Continue with Google", "Continue with Apple", "Continue with Yahoo", "Continue with phone number"]) {
    await expect(page.getByRole("button", { name: label })).toBeVisible();
  }
  await shot(page, "customer-login-390");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByText("This sign-in option is coming soon. Please use email for now.")).toBeVisible();
  await expect(page).toHaveURL(/\/login\/customer/);
  await page.goto("/login/mechanic");
  await expect(page.getByText("MECHANIC")).toBeVisible();
  await shot(page, "mechanic-login-390");
  await page.getByRole("link", { name: "Switch role" }).click();
  await expect(page).toHaveURL(/\/login\/?$/);
});

test("customer account, ZIP result, login, logout, and forgot password", async ({ page }) => {
  const account = person("customer");
  await page.goto("/login/customer/create-account");
  await shot(page, "customer-sign-up-390");
  await page.getByLabel("First name").fill("Casey");
  await page.getByLabel("Last name").fill("Customer");
  await page.getByLabel("Phone number").fill(account.phone);
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your ZIP code" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Keep me updated/ })).not.toBeChecked();
  await page.getByLabel("ZIP code").fill("22030");
  await expect(page.getByLabel("State")).toHaveValue("VA");
  await shot(page, "customer-zip-entry-390");
  await page.getByLabel("Street").fill("10 Main St");
  await page.getByLabel("City").fill("Fairfax");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: NOT_AVAILABLE_TITLE })).toBeVisible();
  await expect(page.getByText(NOT_AVAILABLE_BODY)).toBeVisible();
  await expect(page.getByText("ZIP 22030")).toBeVisible();
  await shot(page, "customer-not-available-390");

  const saved = await pool.query(
    `select p.zip, p.city, p.marketing_opt_in, z.status_at_signup
     from public.profiles p
     join public.zip_interest z on z.user_id = p.id
     where p.email = $1`,
    [account.email],
  );
  expect(saved.rows[0]).toMatchObject({ zip: "22030", city: "Fairfax", marketing_opt_in: false, status_at_signup: "not_available" });

  await page.getByRole("link", { name: "Continue" }).click();
  await expect(page.getByTestId("book-button")).toBeDisabled();
  await expect(page.getByText(NOT_AVAILABLE_TITLE)).toBeVisible();
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  await shot(page, "customer-profile-390");
  await page.goto("/customer");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/login/customer");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your ZIP code" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();

  await page.goto("/login/customer/forgot-password");
  await shot(page, "customer-forgot-password-390");
  await page.getByLabel("Email").fill(account.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists for that email, we sent a reset link.")).toBeVisible();
  const mailbox = await page.request.get(`http://127.0.0.1:54321/test/mailbox?email=${encodeURIComponent(account.email)}`, {
    headers: { "x-local-test": "1" },
  });
  const links = (await mailbox.json()).links as string[];
  expect(links[0]).toContain("code=");
  await page.goto(links[0]);
  await page.getByLabel("New password").fill("brand-new-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Your ZIP code" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await page.goto("/login/customer");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill("brand-new-password");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your ZIP code" })).toBeVisible();
});

test("mechanic account reaches the same ZIP result", async ({ page }) => {
  const account = person("mechanic");
  await page.goto("/login/mechanic/create-account");
  await shot(page, "mechanic-sign-up-390");
  await page.getByLabel("First name").fill("Morgan");
  await page.getByLabel("Last name").fill("Mechanic");
  await page.getByLabel("Phone number").fill(account.phone);
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await page.getByLabel("ZIP code").fill("22030");
  await page.getByLabel("Street").fill("20 Shop Rd");
  await page.getByLabel("City").fill("Fairfax");
  await page.getByLabel("Years of experience").fill("8");
  await page.getByLabel("Brakes").check();
  await shot(page, "mechanic-zip-entry-390");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText("ZIP 22030")).toBeVisible();
  await expect(page.getByText(NOT_AVAILABLE_TITLE)).toBeVisible();
  await shot(page, "mechanic-not-available-390");
  await page.getByRole("link", { name: "Continue" }).click();
  await expect(page.getByTestId("book-button")).toBeDisabled();
  await page.goto("/mechanic/profile");
  await shot(page, "mechanic-profile-390");
  await page.goto("/mechanic");
  await page.getByRole("button", { name: "Log out" }).click();
  await page.goto("/login/mechanic");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your ZIP code" })).toBeVisible();
  await page.goto("/login/mechanic/forgot-password");
  await shot(page, "mechanic-forgot-password-390");
});

test("a customer cannot use mechanic pages and the reverse", async ({ page }) => {
  const customer = person("customer");
  await page.goto("/login/customer/create-account");
  await page.getByLabel("First name").fill("Casey");
  await page.getByLabel("Last name").fill("Customer");
  await page.getByLabel("Phone number").fill(customer.phone);
  await page.getByLabel("Email").fill(customer.email);
  await page.getByLabel("Password").fill(customer.password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your ZIP code" })).toBeVisible();
  await page.goto("/mechanic");
  await expect(page.getByTestId("role-blocked")).toBeVisible();
  await shot(page, "role-blocked-customer-on-mechanic-390");
  await page.evaluate(() => window.localStorage.clear());

  const mechanic = person("mechanic");
  await page.goto("/login/mechanic/create-account");
  await page.getByLabel("First name").fill("Morgan");
  await page.getByLabel("Last name").fill("Mechanic");
  await page.getByLabel("Phone number").fill(mechanic.phone);
  await page.getByLabel("Email").fill(mechanic.email);
  await page.getByLabel("Password").fill(mechanic.password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your ZIP code" })).toBeVisible();
  await page.goto("/customer");
  await expect(page.getByTestId("role-blocked")).toBeVisible();
  await shot(page, "role-blocked-mechanic-on-customer-390");
});

test("owner stats separate tracked history from counted visits", async ({ page }) => {
  const account = person("customer");
  await page.goto("/login/customer/create-account");
  await page.getByLabel("First name").fill("Casey");
  await page.getByLabel("Last name").fill("Customer");
  await page.getByLabel("Phone number").fill(account.phone);
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await page.getByLabel("ZIP code").fill("22030");
  await page.getByLabel("Street").fill("10 Main St");
  await page.getByLabel("City").fill("Fairfax");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.goto("/owner/stats");
  await expect(page.getByTestId("owner-denied")).toBeVisible();
  await expect(page.getByText("Family and friends (tracked)")).toHaveCount(0);
  await pool.query("update public.profiles set is_admin = true where email = $1", [account.email]);
  await page.goto("/owner/stats");
  await expect(page.getByText("Family and friends (tracked)")).toBeVisible();
  await expect(page.getByText(/owner estimate/i)).toHaveCount(0);
  const counted = Number(await page.getByTestId("counted-only").innerText());
  const combined = Number(await page.getByTestId("combined-total").innerText());
  expect(combined).toBe(counted + 100);
  await expect(page.getByTestId("leads-table")).toContainText(account.email);
  await expect(page.getByTestId("leads-table")).toContainText("22030");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download CSV" }).click(),
  ]);
  const file = await download.path();
  expect(file).toBeTruthy();
  const text = await readFile(file ?? "", "utf8");
  expect(text).toContain(account.email);
  expect(text).toContain("22030");
  await page.screenshot({ path: `${artifacts}/owner-stats-390.png`, fullPage: true });
});

test("page visits store a source and never a full referrer", async ({ browser }) => {
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (iPhone) Instagram",
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  const pending = page.waitForResponse((response) => response.url().includes("/page_visits") && response.request().method() === "POST");
  await page.goto("/", { referer: "https://l.instagram.com/reel/abc?user=secret" });
  await pending;
  const visitor = await page.evaluate(() => window.localStorage.getItem("uniqu3.visitor"));
  const rows = await pool.query("select path, referrer_domain, source from public.page_visits where visitor_id = $1", [visitor]);
  expect(rows.rows[0]).toMatchObject({ path: "/", referrer_domain: "l.instagram.com", source: "instagram" });
  expect(JSON.stringify(rows.rows[0])).not.toContain("secret");
  await context.close();

  const direct = await browser.newContext({ viewport: { width: 320, height: 700 } });
  const directPage = await direct.newPage();
  const directHit = directPage.waitForResponse((response) => response.url().includes("/page_visits") && response.request().method() === "POST");
  await directPage.goto("/?src=instagram");
  await directHit;
  const directId = await directPage.evaluate(() => window.localStorage.getItem("uniqu3.visitor"));
  const directRows = await pool.query("select path, source from public.page_visits where visitor_id = $1", [directId]);
  expect(directRows.rows[0]).toMatchObject({ path: "/", source: "instagram" });
  const wide = await directPage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  expect(wide).toBe(true);
  await direct.close();
});

test("ported pages at 390px", async ({ page }) => {
  const pages: [string, string][] = [
    ["/home", "home-390"],
    ["/search", "search-390"],
    ["/describe", "describe-390"],
    ["/book", "book-step-1-390"],
    ["/book/confirmation", "book-confirmation-390"],
    ["/browse/categories", "browse-categories-390"],
    ["/browse/mobile", "browse-mobile-390"],
    ["/preview/on-the-way", "arrival-preview-390"],
    ["/account", "account-390"],
    ["/inbox", "inbox-390"],
    ["/bookings", "bookings-390"],
    ["/legal/privacy", "privacy-390"],
    ["/legal/terms", "terms-390"],
    ["/about", "about-390"],
  ];
  for (const [path, name] of pages) {
    await page.goto(path);
    await shot(page, name);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    expect(fits, path).toBe(true);
  }
});

test("layouts at 320 and 390 do not overflow sideways", async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 780 });
    for (const path of ["/login/customer", "/login/mechanic", "/login/customer/create-account", "/about"]) {
      await page.goto(path);
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
      expect(fits, `${path} at ${width}`).toBe(true);
    }
  }
});
