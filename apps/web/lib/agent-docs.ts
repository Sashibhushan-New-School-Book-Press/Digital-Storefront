import "server-only";
import { bookFormatLabel } from "@repo/database/book-formats";
import { withFallback } from "@/lib/safe-fetch";
import { getCachedContent, getCachedFaqs } from "@/lib/cms";
import { SAMPLE_FAQS } from "@/lib/sample-data";
import { bookToListing } from "@/lib/books";
import { formatINRWhole } from "@/lib/format";
import { loadHomeBooks, popularFirst } from "@/lib/home-books";
import { buildDepartments, POLICY_PAGES, type Department } from "@/lib/navigation";
import { getSiteFacts } from "@/lib/site-facts";
import { buildHomeMarkdown, buildLlmsTxt, type MarkdownLink, type MarkdownSection } from "@/lib/agent-markdown";

/**
 * Loads what `/llms.txt` and `/index.md` say (lib/agent-markdown.ts builds
 * the text). The same cached reads as the pages: the department bar, Site
 * Settings, the homepage copy, FAQs and books, so admin edits show up here
 * when they show up on the site.
 */

/** The department bar as link sections; a flattened bar (one category) becomes one "Shop" list. */
export function shopSections(departments: readonly Department[]): MarkdownSection[] {
  const flat = departments.filter((department) => !department.columns?.length);
  const grouped = departments
    .filter((department) => department.columns?.length)
    .map((department) => ({
      title: department.label,
      links: department.columns!.flatMap((column) =>
        column.items.map((item) => ({ label: item.label, href: item.href, note: item.note }))
      ),
    }));
  const sections = flat.length
    ? [{ title: "Shop", links: flat.map((department) => ({ label: department.label, href: department.href })) }, ...grouped]
    : grouped;
  // The e-book creation packages have no department of their own; the footer links them too.
  return [...sections, { title: "Publishing services", links: [{ label: "E-book creation packages", href: "/services" }] }];
}

export const COMPANY_LINKS: MarkdownLink[] = [
  { label: "About us", href: "/about" },
  { label: "Contact us", href: "/contact" },
];

export const POLICY_LINKS: MarkdownLink[] = POLICY_PAGES.filter((page) => page.href !== "/contact").map((page) => ({
  label: page.label,
  href: page.href,
}));

export async function loadLlmsTxt(): Promise<string> {
  const [facts, departments] = await Promise.all([getSiteFacts(), buildDepartments()]);
  return buildLlmsTxt({ facts, shop: shopSections(departments), company: COMPANY_LINKS, policies: POLICY_LINKS });
}

/** The homepage's bands, in the order app/page.tsx shows them. */
const BAND_KEYS = [
  ["homepage.educationalLearning.title", "homepage.educationalLearning.body"],
  ["homepage.professionalProducts.title", "homepage.professionalProducts.body"],
  ["homepage.digitalTechSolutions.title", "homepage.digitalTechSolutions.body"],
  ["homepage.publishing.title", "homepage.publishing.body"],
  ["homepage.lifestyle.title", "homepage.lifestyle.body"],
] as const;

export async function loadHomeMarkdown(): Promise<string> {
  const [facts, departments, content, bookRows, faqs] = await Promise.all([
    getSiteFacts(),
    buildDepartments(),
    getCachedContent(),
    loadHomeBooks(),
    withFallback(() => getCachedFaqs(), SAMPLE_FAQS),
  ]);

  const popular = popularFirst(bookRows.map(bookToListing)).map((book) => ({
    title: book.title,
    author: book.author,
    href: `/educational-material/books/${book.slug}`,
    price: `${book.priceVaries ? "from " : ""}${formatINRWhole(book.fromPriceCents)}`,
    formats: book.formats.map(bookFormatLabel),
  }));

  return buildHomeMarkdown({
    facts,
    popular: {
      title: content["homepage.popular.title"],
      standfirst: content["homepage.popular.standfirst"],
      books: popular,
    },
    bands: BAND_KEYS.map(([title, body]) => ({ title: content[title], body: content[body] })),
    faq: { title: content["homepage.faq.title"], items: faqs },
    shop: shopSections(departments),
    more: [...COMPANY_LINKS, ...POLICY_LINKS, { label: "llms.txt", href: "/llms.txt" }],
  });
}
