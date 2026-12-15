import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma, type ProductLine } from "@repo/database";
import { withFallback } from "@/lib/safe-fetch";
import { listingEntryTags, productEntryTags } from "@repo/cache/tags";
import { productsCache, reviveProduct } from "@/lib/products-cache";
import { getCachedPricingConfig } from "@/lib/cms";
import { countBookListings, fetchBookPage } from "@/lib/books-data";
import { BOOKS_PAGE_SIZE, parseBookQuery } from "@/lib/books-query";
import { productRating } from "@/lib/books";
import type { ListingLine } from "@/lib/product-lines";
import { BooksCatalogue } from "@/components/commerce/books-catalogue";
import { ProductPage, type ProductPageData } from "@/components/commerce/product-page";
import type { ProductTileData } from "@/components/commerce/product-tile";
import { getSiteFacts } from "@/lib/site-facts";
import { absoluteUrl, productNode } from "@/lib/structured-data";
import { JsonLd } from "@/components/primitives/json-ld";

/**
 * The listing and detail pages shared by the three simpler Educational
 * Materials lines — Educational Charts, Worksheets and Activity Puzzles,
 * Teaching and Learning Materials. Each route folder is a two-line wrapper
 * passing its `ListingLine`; the rows are whatever `apps/admin` wrote to
 * `Product` with that `productLine`, cached under the line's
 * `catalogue:<line>` and each item's `product:<slug>` tags, which an admin
 * save or an order expires (`lib/products-cache`).
 *
 * Books keep their own routes (`../books`) for the edition / e-book logic.
 */

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function LineListingPage({ line, searchParams }: { line: ListingLine; searchParams: SearchParams }) {
  const query = parseBookQuery(await searchParams);

  const [{ items, nextCursor }, total] = await Promise.all([
    fetchBookPage({ query, cursor: null, limit: BOOKS_PAGE_SIZE, productLine: line.productLine }),
    countBookListings(query, line.productLine),
  ]);

  return (
    <BooksCatalogue
      line={line}
      initialItems={items}
      initialCursor={nextCursor}
      total={total}
      availableGenres={[]}
      query={query}
    />
  );
}

/** One published row of this line, or `null` — never another line's item at the same slug. */
const cachedLineProduct = productsCache(
  "line-product",
  (productLine: ProductLine, slug: string) => productEntryTags(productLine, slug),
  (productLine: ProductLine, slug: string) => prisma.product.findFirst({ where: { slug, productLine, isPublished: true } })
);

const cachedLineRelated = productsCache(
  "line-related",
  (productLine: ProductLine) => listingEntryTags(productLine),
  (productLine: ProductLine, slug: string) =>
    prisma.product.findMany({
      where: { isPublished: true, productLine, NOT: { slug } },
      orderBy: { createdAt: "desc" },
      take: 8,
    })
);

function loadLineProduct(line: ListingLine, slug: string) {
  return withFallback(async () => reviveProduct(await cachedLineProduct(line.productLine, slug)), null);
}

// Admin-controlled per-product SEO — see the apps/admin line form.
export async function lineProductMetadata(line: ListingLine, slug: string): Promise<Metadata> {
  const product = await loadLineProduct(line, slug);
  if (!product) return {};
  return {
    alternates: { canonical: `${line.base}/${slug}` },
    title: product.metaTitle || product.title,
    description: product.metaDescription || product.description || undefined,
    openGraph: product.ogImageUrl ? { images: [product.ogImageUrl] } : undefined,
  };
}

export async function LineProductPage({ line, slug }: { line: ListingLine; slug: string }) {
  const [product, pricing, relatedRows, facts] = await Promise.all([
    loadLineProduct(line, slug),
    getCachedPricingConfig(),
    withFallback(async () => (await cachedLineRelated(line.productLine, slug)).map((row) => reviveProduct(row)), []),
    getSiteFacts(),
  ]);
  if (!product) notFound();

  const rating = productRating(product);
  const structuredData = productNode({
    baseUrl: facts.baseUrl,
    path: `${line.base}/${product.slug}`,
    kind: "product",
    name: product.title,
    description: product.description,
    image: absoluteUrl(facts.baseUrl, product.coverImageUrl),
    sku: product.id,
    sellerName: facts.name,
    offers: [
      {
        priceCents: product.priceCents,
        available:
          product.inventoryStatus !== "OUT_OF_STOCK" &&
          product.inventoryStatus !== "COMING_SOON" &&
          !(product.stockQty !== null && product.stockQty <= 0),
      },
    ],
    rating: rating === undefined ? null : { value: rating, count: product.reviewCount },
  });

  const related: ProductTileData[] = relatedRows.map((row) => ({
    id: row.id,
    type: "PHYSICAL_BOOK",
    title: row.title,
    author: row.author,
    slug: row.slug,
    href: `${line.base}/${row.slug}`,
    priceCents: row.priceCents,
    coverImageUrl: row.coverImageUrl ?? null,
    stockQty: row.stockQty,
    rating: productRating(row),
    reviewCount: row.reviewCount,
  }));

  return (
    <>
      <JsonLd nodes={[structuredData]} />
      <ProductPage
        line={line}
        related={related}
        pricing={pricing}
        product={
          {
            ...product,
            type: "PHYSICAL_BOOK",
            genre: undefined,
            rating,
            reviewCount: product.reviewCount,
          } as ProductPageData
        }
      />
    </>
  );
}
