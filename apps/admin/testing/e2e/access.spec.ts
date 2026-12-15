import { expect, test } from "@playwright/test";

// Signed-out access rules from proxy.ts: every route — API routes included —
// needs a staff session, except the anchored PUBLIC_PATHS.

test("the staff sign-in page loads @smoke", async ({ page }) => {
  const response = await page.goto("/sign-in");

  expect(response?.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Staff sign in" })).toBeVisible();
  // Accounts are Owner-invited only; there must be no way to sign up here.
  await expect(page.getByRole("link", { name: /sign up|create an account/i })).toHaveCount(0);
});

for (const path of ["/", "/educational-material/books", "/orders", "/settings/roles"]) {
  test(`${path} sends a signed-out visitor to sign in @smoke`, async ({ page }) => {
    await page.goto(path);

    await expect(page).toHaveURL(/\/sign-in\?next=/);
  });
}

test("robots.txt turns every crawler and AI use away @smoke", async ({ request }) => {
  const response = await request.get("/robots.txt");

  expect(response.status()).toBe(200);
  const text = await response.text();
  expect(text).toContain("Disallow: /");
  expect(text).toContain("Content-Signal: search=no, ai-input=no, ai-train=no");
  expect(text).not.toContain("Sitemap:");
});

for (const path of ["/.well-known/mcp/server-card.json", "/sitemap.xml"]) {
  test(`${path} is a plain 404, not a sign-in redirect @smoke`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });

    expect(response.status()).toBe(404);
  });
}

test("a signed-out 404 doesn't show the staff menu @smoke", async ({ page }) => {
  // `.txt` skips the proxy, so this is Next's own not-found page.
  const response = await page.goto("/llms.txt");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
});

test("the public paths are anchored: /joinx is not /join @smoke", async ({ page }) => {
  await page.goto("/joinx");

  await expect(page).toHaveURL(/\/sign-in\?next=%2Fjoinx/);
});

test("a bogus invite link is refused, not signed up", async ({ page }) => {
  await page.goto("/join/not-a-real-token");

  await expect(page.getByRole("heading", { name: "This link isn’t valid" })).toBeVisible();
});

test("forgot-password is reachable while signed out", async ({ page }) => {
  await page.goto("/forgot-password");

  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
});

test("the upload API refuses a signed-out caller @smoke", async ({ request }) => {
  const response = await request.post("/api/uploads", { maxRedirects: 0, multipart: { file: "x" } });

  // The proxy redirects to sign-in (or the route answers 401/403) — anything
  // but a successful upload.
  expect([301, 302, 303, 307, 308, 401, 403]).toContain(response.status());
});

test("pages are served with a nonce Content-Security-Policy @smoke", async ({ request }) => {
  const response = await request.get("/sign-in");
  const csp = response.headers()["content-security-policy"] ?? response.headers()["content-security-policy-report-only"];

  expect(csp).toMatch(/script-src[^;]*'nonce-/);
  expect(response.headers()["x-frame-options"] ?? csp).toMatch(/DENY|frame-ancestors 'none'/i);
});
