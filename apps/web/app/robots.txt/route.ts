import { deploymentEnv } from "@repo/security/env";
import { robotsTxt } from "@/lib/robots-txt";
import { siteUrl } from "@/lib/site-url";

// A route, not app/robots.ts: Next's robots format has no Content-Signal
// line. See lib/robots-txt.ts.
export function GET() {
  // Preview and local builds must never be indexed alongside production.
  const deployment = deploymentEnv();
  const production = deployment ? deployment === "production" : process.env.NODE_ENV === "production";

  return new Response(robotsTxt({ production, baseUrl: siteUrl() }), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
