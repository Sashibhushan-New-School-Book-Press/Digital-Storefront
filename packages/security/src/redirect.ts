/**
 * Post-sign-in redirect targets come from the URL (`?next=`), so they are
 * attacker-controlled. Only a same-origin *path* is ever followed: anything
 * with a scheme, a protocol-relative `//host`, a backslash (browsers treat
 * `/\host` like `//host`) or a control character falls back to `fallback`.
 *
 * Pure and dependency-free so both Client Components (the sign-in pages)
 * and the proxy can use it.
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;

  // Final check: resolving against a dummy origin must not change the origin.
  try {
    const resolved = new URL(value, "https://same-origin.invalid");
    if (resolved.origin !== "https://same-origin.invalid") return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

/** A Next.js `redirects()` entry: structurally Next's `Redirect`, without importing Next here. */
export interface HostRedirect {
  source: string;
  has: { type: "host"; value: string }[];
  destination: string;
  permanent: true;
}

/**
 * The `redirects()` rule that sends a site's www/non-www twin to its main
 * address, keeping the path and query. With `https://www.example.in` as the
 * main origin, `example.in/books?page=2` is permanently redirected to
 * `https://www.example.in/books?page=2`; with `https://admin.example.in`,
 * `www.admin.example.in` goes to `admin.example.in`. Search engines then
 * index one copy of the site, and every session lives on one host.
 *
 * Only an https origin on a real domain gets a rule, so local runs
 * (`http://localhost:3000`) and unset variables get none. Every other host,
 * such as a Vercel preview URL, is left alone.
 */
export function canonicalHostRedirects(mainOrigin: string | null | undefined): HostRedirect[] {
  let url: URL;
  try {
    url = new URL(mainOrigin?.trim() ?? "");
  } catch {
    return [];
  }
  const host = url.hostname;
  const isIp = /^[\d.]+$/.test(host) || host.startsWith("[");
  if (url.protocol !== "https:" || !host.includes(".") || isIp) return [];

  const twin = host.startsWith("www.") ? host.slice("www.".length) : `www.${host}`;
  // Next matches a `has` value as an anchored regular expression against the
  // lower-cased Host header (port removed), so the dots must be literal.
  const twinPattern = twin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [
    { source: "/:path*", has: [{ type: "host", value: twinPattern }], destination: `${url.origin}/:path*`, permanent: true },
  ];
}
