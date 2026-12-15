import { loadHomeMarkdown } from "@/lib/agent-docs";
import { siteUrl } from "@/lib/site-url";

/**
 * The homepage as Markdown (lib/agent-markdown.ts), far fewer tokens for an
 * agent than the HTML. Reached directly, or at `/` itself: proxy.ts rewrites
 * a request for `/` whose Accept header prefers `text/markdown` to here.
 *
 * Because it can be the body of `/`, it's never stored by a shared cache:
 * one that ignored `Vary: Accept` would hand Markdown to browsers. The HTML
 * homepage can't carry `Vary: Accept` itself (Next sets a page's Vary and
 * drops ours), but it's `private, no-store` like every dynamic page, so no
 * shared cache keeps either version. It names the HTML page as canonical.
 */
export async function GET() {
  return new Response(await loadHomeMarkdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
      Vary: "Accept",
      Link: `<${siteUrl()}/>; rel="canonical"`,
    },
  });
}
