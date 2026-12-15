// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WebMcpTools, type AgentContact, type AgentPage } from "@/components/layout/webmcp-tools";

// The in-browser agent tools: they register with the page's model context on
// mount, unregister on unmount, and each one answers with JSON text.

type Tool = {
  name: string;
  inputSchema: { type: string; required?: string[] };
  annotations?: { readOnlyHint?: boolean };
  execute: (input?: Record<string, unknown>, options?: unknown) => Promise<string>;
};

const PAGES: AgentPage[] = [
  { section: "About and contact", label: "About us", path: "/about" },
  { section: "Policies", label: "Privacy policy", path: "/privacy-policy" },
];

const CONTACT: AgentContact = {
  name: "New School Book Press",
  email: "hello@example.in",
  telephone: null,
  address: "1 College Street, Kolkata",
  whatsAppUrl: null,
};

let registered: { tool: Tool; signal?: AbortSignal }[];

function installModelContext(where: "document" | "navigator") {
  const context = {
    registerTool: vi.fn((tool: Tool, options?: { signal?: AbortSignal }) => {
      registered.push({ tool, signal: options?.signal });
      return Promise.resolve();
    }),
  };
  Object.defineProperty(where === "document" ? document : navigator, "modelContext", { value: context, configurable: true });
  return context;
}

function toolNamed(name: string): Tool {
  const entry = registered.find(({ tool }) => tool.name === name);
  if (!entry) throw new Error(`${name} wasn't registered`);
  return entry.tool;
}

beforeEach(() => {
  registered = [];
});

afterEach(() => {
  delete (document as { modelContext?: unknown }).modelContext;
  delete (navigator as { modelContext?: unknown }).modelContext;
  vi.unstubAllGlobals();
});

describe("WebMcpTools", () => {
  it("does nothing in a browser without WebMCP", () => {
    expect(() => render(<WebMcpTools pages={PAGES} contact={CONTACT} />)).not.toThrow();
  });

  it("registers three read-only tools on document.modelContext, and unregisters them on unmount", () => {
    installModelContext("document");
    const { unmount } = render(<WebMcpTools pages={PAGES} contact={CONTACT} />);

    expect(registered.map(({ tool }) => tool.name)).toEqual(["search_catalogue", "list_site_pages", "get_contact_details"]);
    expect(registered.every(({ tool }) => tool.annotations?.readOnlyHint && tool.inputSchema.type === "object")).toBe(true);

    unmount();
    expect(registered.every(({ signal }) => signal?.aborted)).toBe(true);
  });

  it("falls back to navigator.modelContext on older builds", () => {
    installModelContext("navigator");
    render(<WebMcpTools pages={PAGES} contact={CONTACT} />);

    expect(registered).toHaveLength(3);
  });

  it("searches the catalogue through /api/books and returns priced results with URLs", async () => {
    installModelContext("document");
    const fetchMock = vi.fn(async () =>
      Response.json({
        items: [{ slug: "gitanjali", title: "Gitanjali", author: "Tagore", fromPriceCents: 14900, priceVaries: true, formats: ["PAPERBACK", "EBOOK"] }],
        nextCursor: null,
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<WebMcpTools pages={PAGES} contact={CONTACT} />);

    const result = JSON.parse(await toolNamed("search_catalogue").execute({ query: "  tagore " }));

    expect(fetchMock).toHaveBeenCalledWith("/api/books?q=tagore", expect.anything());
    expect(result.results).toEqual([
      {
        title: "Gitanjali",
        author: "Tagore",
        price: "from ₹149",
        formats: ["Paperback", "E-book"],
        url: `${window.location.origin}/educational-material/books/gitanjali`,
      },
    ]);
    expect(result.resultsPage).toBe(`${window.location.origin}/educational-material/books?q=tagore`);
  });

  it("searches another line when asked, and refuses an empty query without fetching", async () => {
    installModelContext("document");
    const fetchMock = vi.fn(async () => Response.json({ items: [], nextCursor: null }));
    vi.stubGlobal("fetch", fetchMock);
    render(<WebMcpTools pages={PAGES} contact={CONTACT} />);
    const search = toolNamed("search_catalogue");

    await search.execute({ query: "alphabet", line: "educational-charts" });
    expect(fetchMock).toHaveBeenCalledWith("/api/books?q=alphabet&line=educational-charts", expect.anything());

    fetchMock.mockClear();
    expect(await search.execute({ query: "   " })).toMatch(/query/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lists the site's pages and the contact details as absolute URLs", async () => {
    installModelContext("document");
    render(<WebMcpTools pages={PAGES} contact={CONTACT} />);

    expect(JSON.parse(await toolNamed("list_site_pages").execute())).toEqual([
      { section: "About and contact", label: "About us", url: `${window.location.origin}/about` },
      { section: "Policies", label: "Privacy policy", url: `${window.location.origin}/privacy-policy` },
    ]);
    expect(JSON.parse(await toolNamed("get_contact_details").execute())).toEqual({
      name: CONTACT.name,
      email: CONTACT.email,
      address: CONTACT.address,
      contactPage: `${window.location.origin}/contact`,
    });
  });
});
