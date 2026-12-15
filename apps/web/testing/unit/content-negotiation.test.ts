import { describe, expect, it } from "vitest";
import { prefersMarkdown } from "@/lib/content-negotiation";

describe("prefersMarkdown", () => {
  it("is true for an agent asking for Markdown", () => {
    expect(prefersMarkdown("text/markdown")).toBe(true);
    expect(prefersMarkdown("text/markdown, text/html;q=0.9, */*;q=0.1")).toBe(true);
    expect(prefersMarkdown("text/x-markdown")).toBe(true);
  });

  it("is false for a browser", () => {
    expect(
      prefersMarkdown("text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8")
    ).toBe(false);
  });

  it("is false when HTML is preferred or Markdown is refused", () => {
    expect(prefersMarkdown("text/html, text/markdown;q=0.5")).toBe(false);
    expect(prefersMarkdown("text/markdown;q=0")).toBe(false);
  });

  it("is false for a missing header, a wildcard or a nonsense q", () => {
    expect(prefersMarkdown(null)).toBe(false);
    expect(prefersMarkdown("*/*")).toBe(false);
    expect(prefersMarkdown("text/markdown;q=abc")).toBe(false);
  });
});
