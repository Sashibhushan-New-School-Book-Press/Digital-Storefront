/**
 * The back office is staff-only, so every crawler and AI agent is turned
 * away: nothing to index, nothing to quote, nothing to train on. There is
 * deliberately no sitemap or llms.txt. Pages also carry `noindex` (the root
 * layout's metadata and the `X-Robots-Tag` header from next.config.ts).
 *
 * A route rather than app/robots.ts, whose format can't carry the
 * Content-Signal line (https://contentsignals.org). `.txt` is outside
 * proxy.ts's matcher, so this is served without a session.
 */
const ROBOTS_TXT = ["User-Agent: *", "Content-Signal: search=no, ai-input=no, ai-train=no", "Disallow: /", ""].join("\n");

export function GET() {
  return new Response(ROBOTS_TXT, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
