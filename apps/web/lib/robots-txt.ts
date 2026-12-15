/**
 * The body of `/robots.txt` (served by app/robots.txt/route.ts). It's a
 * route rather than Next's `robots.ts` because Next's format can't carry a
 * `Content-Signal` line.
 *
 * Content signals (https://contentsignals.org) say what the content may be
 * used for once it's fetched. The business chose: search engines yes, AI
 * answers that quote or link the pages yes, AI model training no.
 */

// Everything a crawler has no business indexing: per-user pages, the
// checkout flow, auth screens and the API. These are not access controls —
// /account and the wizard are protected in proxy.ts and their layouts.
export const PRIVATE_PATHS = [
  "/account",
  "/cart",
  "/checkout",
  "/payment",
  "/self-publishing/wizard",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/auth/",
  "/unauthorized",
  "/api/",
];

export const PRODUCTION_CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=no";
const BLOCKED_CONTENT_SIGNAL = "search=no, ai-input=no, ai-train=no";

const SIGNALS_LEGEND = [
  "# Content signals (https://contentsignals.org) say how fetched content may be used:",
  "#   search   - building a search index and showing links and short excerpts",
  "#   ai-input - giving pages to an AI model to answer a question (retrieval, grounding)",
  "#   ai-train - training or fine-tuning AI models",
];

/**
 * Production allows everything public and points at the sitemap; any other
 * deployment (local, Vercel previews, the dev environment) blocks every
 * crawler, so it's never indexed alongside production.
 */
export function robotsTxt({ production, baseUrl }: { production: boolean; baseUrl: string }): string {
  const lines = production
    ? [
        ...SIGNALS_LEGEND,
        "",
        "User-Agent: *",
        `Content-Signal: ${PRODUCTION_CONTENT_SIGNAL}`,
        "Allow: /",
        ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`),
        "",
        `Host: ${baseUrl}`,
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ]
    : ["User-Agent: *", `Content-Signal: ${BLOCKED_CONTENT_SIGNAL}`, "Disallow: /"];
  return `${lines.join("\n")}\n`;
}
