import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  faqPageNode,
  jsonLdGraph,
  organizationNode,
  productNode,
  rupees,
  serializeJsonLd,
  websiteNode,
  type OrganizationFacts,
} from "@/lib/structured-data";

const BASE = "https://www.example.in";

const FACTS: OrganizationFacts = {
  baseUrl: BASE,
  name: "New School Book Press",
  legalName: null,
  description: "Books and publishing services.",
  logoUrl: `${BASE}/logo.svg`,
  email: "hello@example.in",
  telephone: "+91 98765 43210",
  address: "1 College Street, Kolkata",
  sameAs: ["https://www.instagram.com/newschoolpress"],
};

describe("organizationNode", () => {
  it("describes the business with its contacts, address and profiles", () => {
    const node = organizationNode(FACTS);

    expect(node).toMatchObject({
      "@type": "Organization",
      "@id": `${BASE}/#organization`,
      name: FACTS.name,
      url: `${BASE}/`,
      email: FACTS.email,
      telephone: FACTS.telephone,
      address: { "@type": "PostalAddress", streetAddress: FACTS.address, addressCountry: "IN" },
      sameAs: FACTS.sameAs,
    });
    expect(node.contactPoint).toEqual([
      expect.objectContaining({ "@type": "ContactPoint", email: FACTS.email, url: `${BASE}/contact` }),
    ]);
  });

  it("leaves out what isn't set rather than publishing blanks", () => {
    const node = organizationNode({ ...FACTS, email: null, telephone: null, address: null, sameAs: [], description: null });

    for (const key of ["email", "telephone", "address", "contactPoint", "sameAs", "description"]) {
      expect(node).not.toHaveProperty(key);
    }
  });

  it("adds the registered name only when it differs from the site name", () => {
    expect(organizationNode({ ...FACTS, legalName: FACTS.name })).not.toHaveProperty("legalName");
    expect(organizationNode({ ...FACTS, legalName: "Sashibhusan Prakashani" }).legalName).toBe("Sashibhusan Prakashani");
  });
});

describe("websiteNode", () => {
  it("offers the books search as a SearchAction", () => {
    expect(websiteNode(FACTS).potentialAction).toEqual({
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${BASE}/educational-material/books?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    });
  });
});

describe("faqPageNode", () => {
  it("is null without questions, so no empty FAQPage is published", () => {
    expect(faqPageNode(BASE, [])).toBeNull();
  });

  it("lists each question with its answer", () => {
    expect(faqPageNode(BASE, [{ question: "Do you ship?", answer: "Across India." }])?.mainEntity).toEqual([
      { "@type": "Question", name: "Do you ship?", acceptedAnswer: { "@type": "Answer", text: "Across India." } },
    ]);
  });
});

describe("productNode", () => {
  it("marks a book as Book and Product, one offer per edition, in rupees", () => {
    const node = productNode({
      baseUrl: BASE,
      path: "/educational-material/books/gitanjali",
      kind: "book",
      name: "Gitanjali",
      author: "Rabindranath Tagore",
      isbn: "9780000000000",
      sellerName: FACTS.name,
      offers: [
        { name: "Paperback", priceCents: 29900, available: false },
        { name: "E-book", priceCents: 14900, available: true },
      ],
      rating: { value: 4.25, count: 12 },
    });

    expect(node["@type"]).toEqual(["Book", "Product"]);
    expect(node.author).toEqual({ "@type": "Person", name: "Rabindranath Tagore" });
    expect(node.offers).toEqual([
      expect.objectContaining({ name: "Paperback", price: "299.00", priceCurrency: "INR", availability: "https://schema.org/OutOfStock" }),
      expect.objectContaining({ name: "E-book", price: "149.00", availability: "https://schema.org/InStock" }),
    ]);
    expect(node.aggregateRating).toMatchObject({ ratingValue: 4.3, reviewCount: 12 });
  });

  it("gives a single-price item one offer object and no rating without reviews", () => {
    const node = productNode({
      baseUrl: BASE,
      path: "/educational-material/educational-charts/alphabet",
      kind: "product",
      name: "Alphabet chart",
      sellerName: FACTS.name,
      offers: [{ priceCents: 9900, available: true }],
      rating: { value: 0, count: 0 },
    });

    expect(node["@type"]).toBe("Product");
    expect(node.offers).toMatchObject({ "@type": "Offer", price: "99.00" });
    expect(node).not.toHaveProperty("aggregateRating");
    expect(node).not.toHaveProperty("author");
  });

  it("describes a publishing package as a Service with a provider", () => {
    const node = productNode({
      baseUrl: BASE,
      path: "/services/ebook-basic",
      kind: "service",
      name: "E-book basic",
      sellerName: FACTS.name,
      offers: [{ priceCents: 499900, available: true }],
    });

    expect(node["@type"]).toBe("Service");
    expect(node.provider).toMatchObject({ "@id": `${BASE}/#organization` });
    expect(node).not.toHaveProperty("brand");
  });
});

describe("helpers", () => {
  it("formats paise as a rupee decimal", () => {
    expect(rupees(49900)).toBe("499.00");
    expect(rupees(5)).toBe("0.05");
  });

  it("makes site paths absolute, keeps https and drops anything else", () => {
    expect(absoluteUrl(BASE, "/images/cover.png")).toBe(`${BASE}/images/cover.png`);
    expect(absoluteUrl(BASE, "https://cdn.example.in/a.png")).toBe("https://cdn.example.in/a.png");
    expect(absoluteUrl(BASE, "//evil.example/a.png")).toBeUndefined();
    expect(absoluteUrl(BASE, "javascript:alert(1)")).toBeUndefined();
    expect(absoluteUrl(BASE, null)).toBeUndefined();
  });

  it("wraps nodes in one @graph and skips the missing ones", () => {
    expect(jsonLdGraph([{ "@type": "Thing" }, null, undefined])).toEqual({
      "@context": "https://schema.org",
      "@graph": [{ "@type": "Thing" }],
    });
  });
});

describe("serializeJsonLd", () => {
  it("can't be closed early by CMS text", () => {
    const json = serializeJsonLd({ name: "</script><script>alert(1)</script><!--" });

    expect(json).not.toContain("<");
    expect(JSON.parse(json)).toEqual({ name: "</script><script>alert(1)</script><!--" });
  });

  it("escapes the Unicode line separators", () => {
    const json = serializeJsonLd({ name: "a b c" });

    expect(json).toContain("\\u2028");
    expect(json).toContain("\\u2029");
    expect(JSON.parse(json).name).toBe("a b c");
  });
});
