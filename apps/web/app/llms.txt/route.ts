import { loadLlmsTxt } from "@/lib/agent-docs";

/**
 * `/llms.txt`: what the site is and its key pages, for AI agents (see
 * lib/agent-markdown.ts). Plain text, as the format asks. A static segment,
 * so it wins over the `(menu)/[slug]` catch-all.
 *
 * Shared caches get the same 5-minute worst case as `/api/books`
 * (docs/adr/0001-caching-strategy.md): the text depends only on cached CMS
 * data, never on who's asking.
 */
export async function GET() {
  return new Response(await loadLlmsTxt(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=240",
    },
  });
}
