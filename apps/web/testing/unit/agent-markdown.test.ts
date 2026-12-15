import { describe, expect, it } from "vitest";
import { buildHomeMarkdown, buildLlmsTxt, mdLine, mdLink, type AgentSiteFacts } from "@/lib/agent-markdown";

const BASE = "https://www.example.in";

const FACTS: AgentSiteFacts = {
  baseUrl: BASE,
  name: "New School Book Press",
  description: "Books, e-books and publishing services.",
  tagline: "All under one roof.",
  email: "hello@example.in",
  telephone: "+91 98765 43210",
  address: "1 College Street, Kolkata",
  whatsAppUrl: "https://wa.me/919876543210",
};

const SHOP = [
  { title: "Educational Materials", links: [{ label: "Books", href: "/educational-material/books" }] },
  { title: "Empty", links: [] },
];

describe("buildLlmsTxt", () => {
  const text = buildLlmsTxt({
    facts: FACTS,
    shop: SHOP,
    company: [{ label: "About us", href: "/about" }],
    policies: [{ label: "Privacy policy", href: "/privacy-policy" }],
  });

  it("opens with a # title and a > summary, as the llms.txt format asks", () => {
    const [title, summary] = text.split("\n\n");

    expect(title).toBe("# New School Book Press");
    expect(summary).toBe("> Books, e-books and publishing services.");
  });

  it("lists the key pages as absolute markdown links under ## sections", () => {
    expect(text).toContain("## Educational Materials\n\n- [Books](https://www.example.in/educational-material/books)");
    expect(text).toContain("- [About us](https://www.example.in/about)");
    expect(text).toContain("- [Privacy policy](https://www.example.in/privacy-policy)");
    expect(text).toContain("- [Sitemap](https://www.example.in/sitemap.xml)");
  });

  it("drops a section with no links", () => {
    expect(text).not.toContain("## Empty");
  });

  it("gives the contacts as links", () => {
    expect(text).toContain("- Email: [hello@example.in](mailto:hello@example.in)");
    expect(text).toContain("- Phone: [+91 98765 43210](tel:+919876543210)");
    expect(text).toContain("- WhatsApp: https://wa.me/919876543210");
  });

  it("leaves out contacts that aren't set", () => {
    const bare = buildLlmsTxt({
      facts: { ...FACTS, email: null, telephone: null, address: null, whatsAppUrl: null, tagline: null },
      shop: [],
      company: [],
      policies: [],
    });

    expect(bare).not.toMatch(/Email:|Phone:|WhatsApp:|Address:/);
    expect(bare).toContain("[Contact page](https://www.example.in/contact)");
  });
});

describe("buildHomeMarkdown", () => {
  const markdown = buildHomeMarkdown({
    facts: FACTS,
    popular: {
      title: "Popular titles",
      standfirst: "What readers are buying.",
      books: [
        { title: "Gitanjali", author: "Tagore", href: "/educational-material/books/gitanjali", price: "from ₹149", formats: ["Paperback", "E-book"] },
      ],
    },
    bands: [{ title: "Educational and Learning", body: "Charts and\nworksheets." }],
    faq: { title: "Common questions", items: [{ question: "Do you ship?", answer: "Across India." }] },
    shop: SHOP,
    more: [{ label: "llms.txt", href: "/llms.txt" }],
  });

  it("follows the homepage: popular titles, bands, shop, questions, contact", () => {
    const order = ["## Popular titles", "## Educational and Learning", "## Educational Materials", "## Common questions", "## Contact", "## More"];
    const positions = order.map((heading) => markdown.indexOf(heading));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("lists each book with its author, price and formats", () => {
    expect(markdown).toContain(
      "- [Gitanjali](https://www.example.in/educational-material/books/gitanjali) by Tagore: from ₹149 (Paperback, E-book)"
    );
  });

  it("keeps CMS body text on one line", () => {
    expect(markdown).toContain("Charts and worksheets.");
  });

  it("gives each question its own heading", () => {
    expect(markdown).toContain("### Do you ship?\n\nAcross India.");
  });
});

describe("escaping", () => {
  it("collapses newlines so CMS text can't start a heading", () => {
    expect(mdLine("Title\n# not a heading")).toBe("Title # not a heading");
  });

  it("escapes brackets in link text and encodes parentheses in the URL", () => {
    expect(mdLink(BASE, "Books [new]", "/books (all)")).toBe("[Books \\[new\\]](https://www.example.in/books%20%28all%29)");
  });
});
