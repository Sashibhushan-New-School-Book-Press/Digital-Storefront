/**
 * schema.org JSON-LD for the storefront: the business (Organization), the
 * site (WebSite, with the catalogue search), the homepage questions
 * (FAQPage), the About and Contact pages, and each product page.
 *
 * Search engines and AI agents read these blocks to learn what the business
 * is and what a page sells, without parsing the HTML. Every value must match
 * what the page itself shows; nothing here is invented for the markup.
 *
 * Pure: the pages load the facts (`lib/site-facts.ts`, their own product
 * rows) and pass them in, so this module is unit-tested without a database.
 * Nodes link to each other by `@id`, so a page's `@graph` can name the
 * Organization once and refer to it from its other nodes.
 */

export type JsonLdNode = { [key: string]: unknown };

export interface OrganizationFacts {
  /** The storefront origin, no trailing slash (`siteUrl()`). */
  baseUrl: string;
  name: string;
  /** The registered name, when it differs from `name`. */
  legalName: string | null;
  description: string | null;
  /** Absolute URL of the logo. */
  logoUrl: string;
  email: string | null;
  telephone: string | null;
  address: string | null;
  /** Profile pages on other sites (social, directories): absolute https URLs. */
  sameAs: string[];
}

export const organizationId = (baseUrl: string) => `${baseUrl}/#organization`;
export const websiteId = (baseUrl: string) => `${baseUrl}/#website`;

/** Drops `undefined`, `null`, empty strings and empty arrays, so the markup carries only real values. */
function compact(node: JsonLdNode): JsonLdNode {
  return Object.fromEntries(
    Object.entries(node).filter(
      ([, value]) => value !== undefined && value !== null && value !== "" && !(Array.isArray(value) && value.length === 0)
    )
  );
}

export function organizationNode(facts: OrganizationFacts): JsonLdNode {
  const { baseUrl } = facts;
  return compact({
    "@type": "Organization",
    "@id": organizationId(baseUrl),
    name: facts.name,
    legalName: facts.legalName && facts.legalName !== facts.name ? facts.legalName : undefined,
    url: `${baseUrl}/`,
    logo: facts.logoUrl,
    description: facts.description,
    email: facts.email,
    telephone: facts.telephone,
    address: facts.address
      ? { "@type": "PostalAddress", streetAddress: facts.address, addressCountry: "IN" }
      : undefined,
    contactPoint:
      facts.email || facts.telephone
        ? [
            compact({
              "@type": "ContactPoint",
              contactType: "customer service",
              email: facts.email,
              telephone: facts.telephone,
              areaServed: "IN",
              url: `${baseUrl}/contact`,
            }),
          ]
        : undefined,
    sameAs: facts.sameAs,
  });
}

/** The site itself, with the catalogue search agents can fill in (`?q=` on the books listing). */
export function websiteNode(facts: Pick<OrganizationFacts, "baseUrl" | "name" | "description">): JsonLdNode {
  const { baseUrl } = facts;
  return compact({
    "@type": "WebSite",
    "@id": websiteId(baseUrl),
    url: `${baseUrl}/`,
    name: facts.name,
    description: facts.description,
    inLanguage: "en-IN",
    publisher: { "@id": organizationId(baseUrl) },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${baseUrl}/educational-material/books?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  });
}

/** The homepage's questions, exactly as the page lists them. */
export function faqPageNode(baseUrl: string, faqs: readonly { question: string; answer: string }[]): JsonLdNode | null {
  if (faqs.length === 0) return null;
  return {
    "@type": "FAQPage",
    "@id": `${baseUrl}/#faq`,
    isPartOf: { "@id": websiteId(baseUrl) },
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

/** The About and Contact pages: a page about the Organization. */
export function webPageNode(
  baseUrl: string,
  page: { type: "AboutPage" | "ContactPage"; path: string; name: string; description?: string | null }
): JsonLdNode {
  const url = `${baseUrl}${page.path}`;
  return compact({
    "@type": page.type,
    "@id": `${url}#webpage`,
    url,
    name: page.name,
    description: page.description,
    isPartOf: { "@id": websiteId(baseUrl) },
    about: { "@id": organizationId(baseUrl) },
  });
}

export interface ProductOfferFacts {
  /** "Paperback", "E-book"… for a book's editions; omitted for a single price. */
  name?: string;
  priceCents: number;
  available: boolean;
}

export interface ProductFacts {
  baseUrl: string;
  /** The product page's path, e.g. `/educational-material/books/<slug>`. */
  path: string;
  /** `book` adds the Book type (author, ISBN, language); `service` describes a publishing package. */
  kind: "book" | "product" | "service";
  name: string;
  description?: string | null;
  /** Absolute image URL. */
  image?: string | null;
  sku?: string;
  author?: string | null;
  isbn?: string | null;
  language?: string | null;
  /** The Organization's name, repeated so the node stands on its own. */
  sellerName: string;
  offers: readonly ProductOfferFacts[];
  rating?: { value: number; count: number } | null;
}

const IN_STOCK = "https://schema.org/InStock";
const OUT_OF_STOCK = "https://schema.org/OutOfStock";

/** An image or link as an absolute URL: https kept, a site path prefixed with the origin, anything else dropped. */
export function absoluteUrl(baseUrl: string, value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  if (/^https:\/\//i.test(value)) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return `${baseUrl}${value}`;
  return undefined;
}

/** Paise to the decimal rupee string schema.org prices use: 49900 → "499.00". */
export function rupees(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function productNode(facts: ProductFacts): JsonLdNode {
  const url = `${facts.baseUrl}${facts.path}`;
  const seller = { "@type": "Organization", "@id": organizationId(facts.baseUrl), name: facts.sellerName };
  const offers = facts.offers.map((offer) =>
    compact({
      "@type": "Offer",
      name: offer.name,
      price: rupees(offer.priceCents),
      priceCurrency: "INR",
      availability: offer.available ? IN_STOCK : OUT_OF_STOCK,
      itemCondition: facts.kind === "service" ? undefined : "https://schema.org/NewCondition",
      url,
      seller,
    })
  );
  const isBook = facts.kind === "book";

  return compact({
    "@type": isBook ? ["Book", "Product"] : facts.kind === "service" ? "Service" : "Product",
    "@id": `${url}#product`,
    url,
    name: facts.name,
    description: facts.description,
    image: facts.image,
    sku: facts.sku,
    // Book properties.
    author: isBook && facts.author ? { "@type": "Person", name: facts.author } : undefined,
    isbn: isBook ? facts.isbn : undefined,
    inLanguage: isBook ? facts.language : undefined,
    // A service is provided; a product is branded and sold.
    provider: facts.kind === "service" ? seller : undefined,
    brand: facts.kind === "service" ? undefined : seller,
    offers: offers.length === 1 ? offers[0] : offers,
    aggregateRating:
      facts.rating && facts.rating.count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: Number(facts.rating.value.toFixed(1)),
            reviewCount: facts.rating.count,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
  });
}

/** One `<script type="application/ld+json">` body for a page's nodes. */
export function jsonLdGraph(nodes: readonly (JsonLdNode | null | undefined)[]): JsonLdNode {
  return { "@context": "https://schema.org", "@graph": nodes.filter((node): node is JsonLdNode => Boolean(node)) };
}

/**
 * JSON for a `<script>` data block. Escaping `<` means CMS text containing
 * `</script>` or `<!--` can't end the block early and inject markup; the
 * line separators are escaped because some parsers treat them as newlines.
 */
export function serializeJsonLd(data: JsonLdNode): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
