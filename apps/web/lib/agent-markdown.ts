/**
 * The storefront as Markdown, for AI agents: `/llms.txt` (the llms.txt
 * format: a `# ` title, a `> ` summary, then sections of links) and the
 * homepage's Markdown version, `/index.md`, which proxy.ts also serves at
 * `/` to a request that asks for `Accept: text/markdown`.
 *
 * Pure: `lib/agent-docs.ts` loads the facts and the routes call it, so the
 * builders are unit-tested without a database. Every word is either CMS
 * copy the HTML pages show too, or a page's name; links are absolute.
 */

export interface MarkdownLink {
  label: string;
  /** A site path (`/about`) or an absolute URL. */
  href: string;
  note?: string;
}

export interface MarkdownSection {
  title: string;
  links: MarkdownLink[];
}

export interface AgentSiteFacts {
  baseUrl: string;
  name: string;
  description: string | null;
  tagline: string | null;
  email: string | null;
  telephone: string | null;
  address: string | null;
  whatsAppUrl: string | null;
}

/** One line of CMS text: newlines collapsed, so it can't start a heading or list. */
export function mdLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Link text: one line, with the brackets and backslashes that would end the link escaped. */
function mdLinkText(text: string): string {
  return mdLine(text).replace(/([\\[\]])/g, "\\$1");
}

function absolute(baseUrl: string, href: string): string {
  return href.startsWith("/") && !href.startsWith("//") ? `${baseUrl}${href}` : href;
}

/** `[label](url)` with the URL made absolute; spaces and parentheses in it encoded. */
export function mdLink(baseUrl: string, label: string, href: string): string {
  const url = absolute(baseUrl, href).replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29");
  return `[${mdLinkText(label)}](${url})`;
}

function linkList(baseUrl: string, links: readonly MarkdownLink[]): string {
  return links
    .map((link) => `- ${mdLink(baseUrl, link.label, link.href)}${link.note ? `: ${mdLine(link.note)}` : ""}`)
    .join("\n");
}

function sections(baseUrl: string, list: readonly MarkdownSection[]): string[] {
  return list
    .filter((section) => section.links.length > 0)
    .map((section) => `## ${mdLine(section.title)}\n\n${linkList(baseUrl, section.links)}`);
}

function heading(facts: AgentSiteFacts): string[] {
  const blocks = [`# ${mdLine(facts.name)}`];
  if (facts.description) blocks.push(`> ${mdLine(facts.description)}`);
  if (facts.tagline && facts.tagline !== facts.description) blocks.push(mdLine(facts.tagline));
  return blocks;
}

function contactLines(facts: AgentSiteFacts): string[] {
  return [
    facts.email ? `- Email: [${mdLinkText(facts.email)}](mailto:${facts.email})` : null,
    facts.telephone ? `- Phone: [${mdLinkText(facts.telephone)}](tel:${facts.telephone.replace(/[^\d+]/g, "")})` : null,
    facts.whatsAppUrl ? `- WhatsApp: ${facts.whatsAppUrl}` : null,
    facts.address ? `- Address: ${mdLine(facts.address)}` : null,
    `- ${mdLink(facts.baseUrl, "Contact page", "/contact")}: support hours, the Grievance Officer and business details`,
  ].filter((line): line is string => line !== null);
}

/**
 * `/llms.txt`. `shop` is the department bar (what the site sells);
 * `company` and `policies` are the About, Contact and policy pages.
 */
export function buildLlmsTxt(input: {
  facts: AgentSiteFacts;
  shop: readonly MarkdownSection[];
  company: readonly MarkdownLink[];
  policies: readonly MarkdownLink[];
}): string {
  const { facts } = input;
  const { baseUrl } = facts;

  const blocks = [
    ...heading(facts),
    [
      `This is the online store of ${mdLine(facts.name)}, in India. Prices are in Indian rupees (INR).`,
      "Anyone can browse and search the catalogue; buying needs a customer account.",
      `Search the books with ${baseUrl}/educational-material/books?q=<words>.`,
      `Every page listed here is also summarised in ${baseUrl}/index.md.`,
    ].join(" "),
    ...sections(baseUrl, input.shop),
    ...sections(baseUrl, [
      { title: "About and contact", links: [...input.company] },
      { title: "Policies", links: [...input.policies] },
    ]),
    `## Contact\n\n${contactLines(facts).join("\n")}`,
    `## Optional\n\n${linkList(baseUrl, [
      { label: "Homepage in Markdown", href: "/index.md" },
      { label: "Sitemap", href: "/sitemap.xml", note: "every product page" },
    ])}`,
  ];
  return `${blocks.join("\n\n")}\n`;
}

export interface MarkdownBook {
  title: string;
  author: string;
  href: string;
  /** e.g. "from ₹499" */
  price: string;
  formats: string[];
}

/** `/index.md`: the homepage's own sections, in its order, as Markdown. */
export function buildHomeMarkdown(input: {
  facts: AgentSiteFacts;
  popular: { title: string; standfirst: string; books: readonly MarkdownBook[] };
  bands: readonly { title: string; body: string }[];
  faq: { title: string; items: readonly { question: string; answer: string }[] };
  shop: readonly MarkdownSection[];
  more: readonly MarkdownLink[];
}): string {
  const { facts } = input;
  const { baseUrl } = facts;
  const blocks = [...heading(facts)];

  if (input.popular.books.length > 0) {
    const books = input.popular.books
      .map(
        (book) =>
          `- ${mdLink(baseUrl, book.title, book.href)}${book.author ? ` by ${mdLine(book.author)}` : ""}: ${book.price}` +
          (book.formats.length ? ` (${book.formats.join(", ")})` : "")
      )
      .join("\n");
    blocks.push(
      `## ${mdLine(input.popular.title)}\n\n${mdLine(input.popular.standfirst)}\n\n${books}\n\n${mdLink(
        baseUrl,
        "All books",
        "/educational-material/books"
      )}`
    );
  }

  for (const band of input.bands) blocks.push(`## ${mdLine(band.title)}\n\n${mdLine(band.body)}`);

  blocks.push(...sections(baseUrl, input.shop));

  if (input.faq.items.length > 0) {
    const items = input.faq.items.map((item) => `### ${mdLine(item.question)}\n\n${item.answer.trim()}`).join("\n\n");
    blocks.push(`## ${mdLine(input.faq.title)}\n\n${items}`);
  }

  blocks.push(`## Contact\n\n${contactLines(facts).join("\n")}`);
  blocks.push(`## More\n\n${linkList(baseUrl, input.more)}`);
  return `${blocks.join("\n\n")}\n`;
}
