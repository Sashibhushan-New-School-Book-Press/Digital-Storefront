import { describe, expect, it } from "vitest";
import { PRIVATE_PATHS, PRODUCTION_CONTENT_SIGNAL, robotsTxt } from "@/lib/robots-txt";

const BASE = "https://www.example.in";

describe("robotsTxt", () => {
  it("in production allows the site, keeps the private paths out and points at the sitemap", () => {
    const text = robotsTxt({ production: true, baseUrl: BASE });

    expect(text).toContain("User-Agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /");
    for (const path of PRIVATE_PATHS) expect(text).toContain(`Disallow: ${path}\n`);
    expect(text).toContain(`Sitemap: ${BASE}/sitemap.xml`);
  });

  it("puts the signal inside the user-agent group, where parsers look for it", () => {
    const lines = robotsTxt({ production: true, baseUrl: BASE }).split("\n");

    expect(lines[lines.indexOf("User-Agent: *") + 1]).toBe(`Content-Signal: ${PRODUCTION_CONTENT_SIGNAL}`);
  });

  it("anywhere else blocks everything and offers no sitemap", () => {
    const text = robotsTxt({ production: false, baseUrl: BASE });

    expect(text).toBe("User-Agent: *\nContent-Signal: search=no, ai-input=no, ai-train=no\nDisallow: /\n");
  });
});
