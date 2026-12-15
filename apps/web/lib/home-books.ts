import "server-only";
import { prisma } from "@repo/database";
import { listingEntryTags } from "@repo/cache/tags";
import { productsCache, reviveDates } from "@/lib/products-cache";
import { withFallback } from "@/lib/safe-fetch";
import { SAMPLE_BOOKS } from "@/lib/sample-data";
import type { BookWithEditions } from "@/lib/books";

// The newest published books with their editions, cached with the books
// listing (`catalogue:BOOK`, `lib/products-cache`). `productLine` keeps charts /
// worksheets / teaching materials — PHYSICAL_BOOK for fulfilment — out.
const cachedLatestBooks = productsCache(
  "home-latest",
  () => listingEntryTags("BOOK"),
  () =>
    prisma.product.findMany({
      where: { productLine: "BOOK", isPublished: true },
      include: { editions: { select: { format: true, priceCents: true, stockQty: true } } },
      orderBy: { createdAt: "desc" },
      take: 24,
    })
);

/**
 * The homepage's books: the 24 newest titles. The homepage and its Markdown
 * version (`/index.md`) both read them here, so they list the same titles.
 */
export function loadHomeBooks(): Promise<BookWithEditions[]> {
  return withFallback(
    async () => (await cachedLatestBooks()).map((row): BookWithEditions => reviveDates(row)),
    SAMPLE_BOOKS as BookWithEditions[]
  );
}

/** The "Popular titles" shelf: the most-reviewed eight. */
export function popularFirst<T extends { reviewCount?: number }>(books: readonly T[], count = 8): T[] {
  return [...books].sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0)).slice(0, count);
}
