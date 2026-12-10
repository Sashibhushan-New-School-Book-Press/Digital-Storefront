import { afterEach, describe, expect, it, vi } from "vitest";
import { canonicalHostRedirects, safeNextPath } from "./redirect";
import { isHttpsUrl, isSafeHref, safeHrefOr } from "./href";
import { buildContentSecurityPolicy, staticSecurityHeaders } from "./headers";
import { clientIp, rateLimit } from "./rate-limit";
import { deploymentEnv } from "./env";

describe("safeNextPath", () => {
  it.each([
    ["/account/library", "/account/library"],
    ["/books?genre=poetry#top", "/books?genre=poetry#top"],
    ["/", "/"],
  ])("keeps same-origin path %s", (input, expected) => {
    expect(safeNextPath(input, "/fallback")).toBe(expected);
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "javascript:alert(1)",
    "evil.example",
    "/\u0000x",
    "/\r\nLocation: x",
    " //evil.example",
    "",
    null,
    undefined,
  ])("rejects %s", (input) => {
    expect(safeNextPath(input as string | null | undefined, "/fallback")).toBe("/fallback");
  });

  it("keeps percent-encoded characters encoded (harmless as a path)", () => {
    expect(safeNextPath("/%0d%0aLocation:x", "/fallback")).toBe("/%0d%0aLocation:x");
  });
});

describe("canonicalHostRedirects", () => {
  // How Next.js matches a `has: host` value: an anchored regular expression
  // against the lower-cased Host header with any port removed.
  const matches = (origin: string, host: string) =>
    canonicalHostRedirects(origin).some((rule) => new RegExp(`^${rule.has[0]!.value}$`).test(host));

  it("sends the bare domain to www", () => {
    expect(canonicalHostRedirects("https://www.example.in")).toEqual([
      { source: "/:path*", has: [{ type: "host", value: "example\\.in" }], destination: "https://www.example.in/:path*", permanent: true },
    ]);
  });

  it("sends www.<subdomain> to the subdomain", () => {
    const [rule] = canonicalHostRedirects("https://admin.example.in/");
    expect(rule?.destination).toBe("https://admin.example.in/:path*");
    expect(matches("https://admin.example.in", "www.admin.example.in")).toBe(true);
  });

  it("matches only the exact twin host", () => {
    expect(matches("https://www.example.in", "example.in")).toBe(true);
    expect(matches("https://www.example.in", "www.example.in")).toBe(false);
    expect(matches("https://www.example.in", "exampleXin")).toBe(false);
    expect(matches("https://www.example.in", "evil-example.in")).toBe(false);
    expect(matches("https://www.example.in", "example.in.evil.com")).toBe(false);
  });

  it.each([undefined, null, "", "  ", "not a url", "http://localhost:3000", "http://www.example.in", "https://localhost", "https://127.0.0.1", "https://[::1]"])(
    "adds no rule for %s",
    (origin) => {
      expect(canonicalHostRedirects(origin)).toEqual([]);
    }
  );
});

describe("isSafeHref", () => {
  it.each(["/about", "#faq", "https://example.com", "http://example.com/x", "mailto:a@b.co", "tel:+911234567890"])(
    "accepts %s",
    (href) => expect(isSafeHref(href)).toBe(true)
  );

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    " javascript:alert(1)",
    "java\tscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:x",
    "//evil.example",
    "/\\evil.example",
    "",
    null,
  ])("rejects %s", (href) => expect(isSafeHref(href as string | null)).toBe(false));

  it("safeHrefOr falls back", () => {
    expect(safeHrefOr("javascript:alert(1)")).toBe("#");
    expect(safeHrefOr("/ok")).toBe("/ok");
  });
});

describe("isHttpsUrl", () => {
  it("accepts https only", () => {
    expect(isHttpsUrl("https://cdn.example.com/a.png")).toBe(true);
    expect(isHttpsUrl("http://cdn.example.com/a.png")).toBe(false);
    expect(isHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpsUrl("data:image/png;base64,AAAA")).toBe(false);
  });
});

describe("headers", () => {
  it("builds a nonce CSP that forbids framing and plugins", () => {
    const csp = buildContentSecurityPolicy({ nonce: "abc", development: false });
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("only adds HSTS in production", () => {
    expect(staticSecurityHeaders({ production: false }).some((h) => h.key === "Strict-Transport-Security")).toBe(false);
    expect(staticSecurityHeaders({ production: true }).some((h) => h.key === "Strict-Transport-Security")).toBe(true);
  });
});

describe("rateLimit (in-memory fallback)", () => {
  it("blocks after the limit within a window", async () => {
    const rule = { name: `test.${Math.random()}`, limit: 3, windowSeconds: 60 };
    const results = [];
    for (let i = 0; i < 5; i++) results.push((await rateLimit(rule, "user-1")).ok);
    expect(results).toEqual([true, true, true, false, false]);
    expect((await rateLimit(rule, "user-2")).ok).toBe(true);
  });
});

describe("clientIp", () => {
  const ip = (headers: Record<string, string>) => clientIp(new Headers(headers));

  it("takes the entry the edge appended, not one the client sent", () => {
    // A client sends its own X-Forwarded-For; Hostinger CDN appends the real address.
    expect(ip({ "x-forwarded-for": "1.2.3.4, 203.0.113.9" })).toBe("203.0.113.9");
    expect(ip({ "x-forwarded-for": "1.2.3.4,5.6.7.8 , 203.0.113.9" })).toBe("203.0.113.9");
  });

  it("reads Vercel's single overwritten entry", () => {
    expect(ip({ "x-forwarded-for": "203.0.113.9" })).toBe("203.0.113.9");
  });

  it("prefers X-Forwarded-For over X-Real-IP", () => {
    expect(ip({ "x-forwarded-for": "203.0.113.9", "x-real-ip": "1.2.3.4" })).toBe("203.0.113.9");
  });

  it("falls back to X-Real-IP, then to a shared key", () => {
    expect(ip({ "x-real-ip": " 203.0.113.9 " })).toBe("203.0.113.9");
    expect(ip({ "x-forwarded-for": " , ", "x-real-ip": "203.0.113.9" })).toBe("203.0.113.9");
    expect(ip({})).toBe("unknown");
  });
});

describe("deploymentEnv", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("reads DEPLOY_ENV on hosts other than Vercel", () => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("DEPLOY_ENV", "production");
    expect(deploymentEnv()).toBe("production");
  });

  it("falls back to Vercel's own VERCEL_ENV", () => {
    vi.stubEnv("DEPLOY_ENV", "");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(deploymentEnv()).toBe("preview");
  });

  it("prefers DEPLOY_ENV when both are set", () => {
    vi.stubEnv("DEPLOY_ENV", "staging");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(deploymentEnv()).toBe("staging");
  });

  it("is undefined for a local or unlabelled build, whatever NODE_ENV says", () => {
    vi.stubEnv("DEPLOY_ENV", " ");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(deploymentEnv()).toBeUndefined();
  });
});
