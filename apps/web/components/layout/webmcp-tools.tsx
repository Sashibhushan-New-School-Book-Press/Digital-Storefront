"use client";
import { useEffect } from "react";
import { bookFormatLabel, type BookFormatValue } from "@repo/database/book-formats";
import { formatINRWhole } from "@/lib/format";
import { BOOKS_LINE, LISTING_LINES, findListingLine } from "@/lib/product-lines";

/**
 * WebMCP: tools an AI agent running in the visitor's browser can call on
 * this page, instead of reading and clicking through the HTML. Each is
 * read-only and does nothing the visitor couldn't do by hand: search the
 * catalogue (the same `GET /api/books` the listing scrolls with), list the
 * site's key pages, and give the contact details. None can touch the cart,
 * an order or an account.
 *
 * The API is Chrome's (developer.chrome.com/docs/ai/webmcp), still in origin
 * trial: `document.modelContext.registerTool(tool, { signal })`, where
 * aborting the signal unregisters. Older builds had it on `navigator` with
 * `unregisterTool(name)`, so both are tried. In a browser without it this
 * renders nothing and does nothing.
 */

export interface AgentPage {
  section: string;
  label: string;
  /** A site path. */
  path: string;
}

export interface AgentContact {
  name: string;
  email: string | null;
  telephone: string | null;
  address: string | null;
  whatsAppUrl: string | null;
}

interface ModelContextTool {
  name: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown> | undefined, options?: unknown) => Promise<string>;
}

interface ModelContext {
  registerTool: (tool: ModelContextTool, options?: { signal?: AbortSignal }) => unknown;
  unregisterTool?: (name: string) => void;
}

/** One row of `GET /api/books`, as far as these tools read it. */
interface CatalogueItem {
  slug: string;
  title: string;
  author: string;
  fromPriceCents: number;
  priceVaries: boolean;
  formats: BookFormatValue[];
}

const MAX_QUERY_LENGTH = 200;

function modelContextOf(): ModelContext | undefined {
  const fromDocument = (document as Document & { modelContext?: ModelContext }).modelContext;
  const fromNavigator = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
  const context = fromDocument ?? fromNavigator;
  return typeof context?.registerTool === "function" ? context : undefined;
}

/** Newer Chrome passes `{ signal }` as execute's second argument; older builds pass something else. */
function signalOf(options: unknown): AbortSignal | undefined {
  const signal = (options as { signal?: unknown } | undefined)?.signal;
  return signal instanceof AbortSignal ? signal : undefined;
}

function absolute(path: string): string {
  return new URL(path, window.location.origin).href;
}

function buildTools(pages: readonly AgentPage[], contact: AgentContact): ModelContextTool[] {
  const lineSlugs = Object.keys(LISTING_LINES);

  return [
    {
      name: "search_catalogue",
      title: "Search the catalogue",
      description:
        "Search the store's books (by title, author or keyword) or one of its other Educational Materials lines. Returns up to 24 matches, each with its price in Indian rupees, formats and page URL.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Words to search for.", minLength: 1, maxLength: MAX_QUERY_LENGTH },
          line: {
            type: "string",
            enum: lineSlugs,
            description: "Which product line to search. Defaults to books.",
          },
        },
        required: ["query"],
      },
      annotations: { readOnlyHint: true },
      async execute(input, options) {
        // The browser doesn't validate input against the schema, so this does.
        const query = typeof input?.query === "string" ? input.query.trim().slice(0, MAX_QUERY_LENGTH) : "";
        if (!query) return "Give the words to search for in `query`.";
        const line = (typeof input?.line === "string" ? findListingLine(input.line) : undefined) ?? BOOKS_LINE;

        const params = new URLSearchParams({ q: query });
        if (line !== BOOKS_LINE) params.set("line", line.slug);
        const response = await fetch(`/api/books?${params}`, {
          headers: { Accept: "application/json" },
          signal: signalOf(options),
        });
        if (!response.ok) return `The search failed (HTTP ${response.status}). Try again in a minute.`;
        const { items } = (await response.json()) as { items: CatalogueItem[] };

        return JSON.stringify({
          query,
          line: line.label,
          results: items.map((item) => ({
            title: item.title,
            author: item.author || undefined,
            price: `${item.priceVaries ? "from " : ""}${formatINRWhole(item.fromPriceCents)}`,
            formats: line.isBook ? item.formats.map(bookFormatLabel) : undefined,
            url: absolute(`${line.base}/${item.slug}`),
          })),
          resultsPage: absolute(`${line.base}?${new URLSearchParams({ q: query })}`),
        });
      },
    },
    {
      name: "list_site_pages",
      title: "List the site's pages",
      description:
        "List this store's key pages, grouped by section: every department and product line, publishing services, About, Contact and the policies (privacy, terms, refunds, shipping).",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      async execute() {
        return JSON.stringify(pages.map((page) => ({ ...page, path: undefined, url: absolute(page.path) })));
      },
    },
    {
      name: "get_contact_details",
      title: "Get contact details",
      description: "The business's name, email, phone, WhatsApp, address and Contact page.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      async execute() {
        return JSON.stringify({
          name: contact.name,
          email: contact.email ?? undefined,
          phone: contact.telephone ?? undefined,
          whatsApp: contact.whatsAppUrl ?? undefined,
          address: contact.address ?? undefined,
          contactPage: absolute("/contact"),
        });
      },
    },
  ];
}

export function WebMcpTools({ pages, contact }: { pages: readonly AgentPage[]; contact: AgentContact }) {
  useEffect(() => {
    const modelContext = modelContextOf();
    if (!modelContext) return;

    const controller = new AbortController();
    const tools = buildTools(pages, contact);
    for (const tool of tools) {
      try {
        // Returns a promise from Chrome 151; a refusal (a duplicate name, say) mustn't surface as an error.
        void Promise.resolve(modelContext.registerTool(tool, { signal: controller.signal })).catch(() => {});
      } catch {
        // Older builds throw synchronously instead.
      }
    }

    return () => {
      controller.abort();
      for (const tool of tools) {
        try {
          modelContext.unregisterTool?.(tool.name);
        } catch {
          // Already gone: the abort unregistered it.
        }
      }
    };
  }, [pages, contact]);

  return null;
}
