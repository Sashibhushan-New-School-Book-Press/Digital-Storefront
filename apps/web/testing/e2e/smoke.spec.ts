import { expect, test } from "@playwright/test";

// @smoke: the quick "is the storefront up?" pass — run after every deploy
// with `npm run test:smoke --workspace=web`. Keep this file fast and free of
// test data: it must pass against an empty catalogue.

const PUBLIC_PAGES = [
  "/",
  "/educational-material/books",
  "/services",
  "/self-publishing",
  "/contact",
  "/about",
  "/terms",
  "/privacy-policy",
  "/refund-policy",
  "/shipping-policy",
];

for (const path of PUBLIC_PAGES) {
  test(`${path} loads @smoke`, async ({ page }) => {
    const response = await page.goto(path);

    expect(response?.status(), `status of ${path}`).toBeLessThan(400);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  });
}

test("an unknown page is a real 404 @smoke", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");

  // A real status, not a streamed 200: there's no loading boundary above
  // (menu)/[slug], which catches every unknown top-level path (see
  // components/layout/page-loading.tsx). Agents read a 200 as "this exists".
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We couldn't find that page" })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content~="noindex"]').first()).toBeAttached();
});

test("the homepage names its canonical URL and describes the business in JSON-LD @smoke", async ({ page }) => {
  await page.goto("/");

  // Next writes the root canonical as the bare origin.
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = blocks.flatMap((block) => (JSON.parse(block)["@graph"] as { "@type": string }[]).map((node) => node["@type"]));
  expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite"]));
  await expect(page.locator('footer a[href="/about"]')).toBeAttached();
});

test("llms.txt is plain text with a title and links @smoke", async ({ request }) => {
  const response = await request.get("/llms.txt");

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/plain");
  const text = await response.text();
  expect(text).toMatch(/^# .+\n\n> /);
  expect(text).toMatch(/\]\(https?:\/\/[^)]+\/about\)/);
});

test("the homepage answers Markdown to an agent that asks for it @smoke", async ({ request }) => {
  const markdown = await request.get("/", { headers: { Accept: "text/markdown" } });
  expect(markdown.headers()["content-type"]).toContain("text/markdown");
  expect(await markdown.text()).toMatch(/^# /);

  const html = await request.get("/", { headers: { Accept: "text/html" } });
  expect(html.headers()["content-type"]).toContain("text/html");
});

test("robots.txt and the sitemap are served @smoke", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBe(true);
  // Outside production (local, Vercel previews) lib/robots-txt.ts blocks everything.
  const productionSite = process.env.VERCEL_ENV === "production" || process.env.E2E_PRODUCTION === "1";
  const text = await robots.text();
  expect(text).toContain(productionSite ? "Sitemap:" : "Disallow: /");
  expect(text).toContain(productionSite ? "Content-Signal: search=yes, ai-input=yes, ai-train=no" : "Content-Signal:");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain("<urlset");
});
