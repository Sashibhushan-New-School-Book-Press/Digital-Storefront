import type { Metadata } from "next";
import { withFallback } from "@/lib/safe-fetch";
import { bookToListing } from "@/lib/books";
import { loadHomeBooks, popularFirst } from "@/lib/home-books";
import { getCachedBanners, getCachedContent, getCachedFaqs, getCachedTestimonials } from "@/lib/cms";
import { SAMPLE_BANNERS, SAMPLE_FAQS, SAMPLE_TESTIMONIALS } from "@/lib/sample-data";
import { SectionHead, Stars, Wrap } from "@/components/primitives";
import { ProductScroller, ProductTile, type ProductTileData } from "@/components/commerce/product-tile";
import { safeHrefOr } from "@repo/security/href";
import { getSiteFacts } from "@/lib/site-facts";
import { faqPageNode, organizationNode, websiteNode } from "@/lib/structured-data";
import { JsonLd } from "@/components/primitives/json-ld";
import {
  DigitalTechBand,
  EducationalLearningBand,
  FaqList,
  Hero,
  LifestyleBand,
  Newsletter,
  ProfessionalProductsBand,
  PublishingBand,
  type ProductLineItem,
} from "@/components/marketing";

// FR-1.1: homepage featuring bestsellers, new releases, and promoted
// product lines.
//
// Every word a shopper reads on this page is admin-controlled. The hero comes
// from the first active `Banner` row (apps/admin: Homepage hero); testimonials
// and FAQs come from their own tables; and every remaining heading and
// description comes from `getContent()` (Homepage text), which merges the
// Publisher's overrides onto the copy this build shipped with.

/**
 * Each department band's linked items — labels and hrefs match the
 * department bar in lib/navigation.ts. Educational and Learning
 * deliberately excludes the general Books line (it already has its own
 * flagship shelf above), which is why it carries three items where the
 * department bar's dropdown carries four.
 */
const EDUCATIONAL_LEARNING_ITEMS: ProductLineItem[] = [
  { label: "Educational Charts", href: "/educational-material/educational-charts" },
  { label: "Worksheets and Activity Puzzles", href: "/educational-material/worksheets-activity-puzzles" },
  { label: "Teaching and Learning Materials", href: "/educational-material/teaching-learning-materials" },
];

/** Placeholder photography for the three Educational and Learning tiles,
 * in the same order as EDUCATIONAL_LEARNING_ITEMS above — swap for real
 * product photography whenever it's shot. */
const EDUCATIONAL_LEARNING_IMAGES = [
  "/images/kindergarten-chart.png",
  "/images/activity-puzzle.png",
  "/images/teaching-kit.png",
];

const PROFESSIONAL_PRODUCT_ITEM: ProductLineItem = { label: "Advocate's Diary (Naya Bandhu)", href: "/advocate-diary" };
const PROFESSIONAL_PRODUCT_IMAGE = "/images/advocates-diary.png";

const DIGITAL_TECH_ITEMS: ProductLineItem[] = [
  { label: "Naya Bandhu (Application)", href: "/naya-bandhu" },
  { label: "Digital Tracking System", href: "/digital-tracking-system" },
];

const PUBLISHING_ITEMS: ProductLineItem[] = [
  { label: "Self Publishing", href: "/self-publishing" },
  { label: "Bulk Publishing", href: "/bulk-publishing" },
];

const LIFESTYLE_ITEM: ProductLineItem = { label: "Indoor Plants (Chatterjee's Green Veranda)", href: "/indoor-plants" };
const LIFESTYLE_IMAGE = "/images/indoor-plants.png";

// The canonical URL (against the root layout's `metadataBase`), and the
// Markdown version of this page for agents: `/index.md`, which proxy.ts also
// serves at `/` to a request that asks for `Accept: text/markdown`.
export const metadata: Metadata = {
  alternates: { canonical: "/", types: { "text/markdown": "/index.md" } },
};

export default async function HomePage() {
  const [bookRows, banners, testimonials, faqs, content, facts] = await Promise.all([
    loadHomeBooks(),
    withFallback(() => getCachedBanners(), SAMPLE_BANNERS),
    withFallback(() => getCachedTestimonials(), SAMPLE_TESTIMONIALS),
    withFallback(() => getCachedFaqs(), SAMPLE_FAQS),
    getCachedContent(),
    getSiteFacts(),
  ]);

  // One tile per title, led by its cheapest printed edition (or the e-book
  // when that's all there is); the e-book's own price rides along as the
  // tile's second line when there's print too.
  const allBooks: ProductTileData[] = bookRows.map((row) => {
    const listing = bookToListing(row);
    const printPrices = row.editions.filter((edition) => edition.format !== "EBOOK").map((edition) => edition.priceCents);
    return {
      id: listing.id,
      type: listing.hasPrint ? "PHYSICAL_BOOK" : "EBOOK",
      title: listing.title,
      author: listing.author,
      slug: listing.slug,
      priceCents: printPrices.length ? Math.min(...printPrices) : listing.fromPriceCents,
      coverImageUrl: listing.coverImageUrl ?? null,
      stockQty: listing.stockQty,
      genre: listing.genre,
      rating: listing.rating,
      reviewCount: listing.reviewCount,
      coverFrom: listing.coverFrom,
      coverTo: listing.coverTo,
    };
  });
  const ebookPrice = new Map(
    bookRows.flatMap((row) => {
      const ebook = row.editions.find((edition) => edition.format === "EBOOK");
      const hasPrint = row.editions.some((edition) => edition.format !== "EBOOK");
      return ebook && hasPrint ? [[row.slug, ebook.priceCents] as const] : [];
    })
  );

  const popular = popularFirst(allBooks);
  const banner = banners[0];

  return (
    <>
      <JsonLd nodes={[organizationNode(facts), websiteNode(facts), faqPageNode(facts.baseUrl, faqs)]} />
      <Hero
        eyebrow={banner?.eyebrow ?? undefined}
        title={banner?.title ?? "Your story, published your way."}
        standfirst={
          banner?.subtitle ??
          "Shop the catalogue, commission an e-book conversion, or launch your own title — manuscript to storefront listing in as little as three weeks."
        }
        primary={banner?.ctaText ? { label: banner.ctaText, href: safeHrefOr(banner.ctaHref, "/self-publishing") } : undefined}
        secondary={
          banner?.secondaryCtaText
            ? { label: banner.secondaryCtaText, href: safeHrefOr(banner.secondaryCtaHref, "/educational-material/books") }
            : undefined
        }
        jackets={allBooks.slice(0, 4).map((book) => ({
          title: book.title,
          author: book.author,
          imageUrl: book.coverImageUrl,
          from: book.coverFrom,
          to: book.coverTo,
        }))}
      />

      <Wrap as="section" className="py-8">
        <SectionHead
          title={content["homepage.popular.title"]}
          standfirst={content["homepage.popular.standfirst"]}
          href="/educational-material/books"
        />
        <ProductScroller>
          {popular.map((product, index) => (
            <ProductTile
              key={product.id}
              product={product}
              flag={index === 0 ? { label: "Bestseller" } : index === 2 ? { label: "New", tone: "tile" } : undefined}
              ebookCents={ebookPrice.get(product.slug)}
            />
          ))}
        </ProductScroller>
      </Wrap>

      <EducationalLearningBand
        title={content["homepage.educationalLearning.title"]}
        body={content["homepage.educationalLearning.body"]}
        items={EDUCATIONAL_LEARNING_ITEMS}
        images={EDUCATIONAL_LEARNING_IMAGES}
      />

      <ProfessionalProductsBand
        title={content["homepage.professionalProducts.title"]}
        body={content["homepage.professionalProducts.body"]}
        item={PROFESSIONAL_PRODUCT_ITEM}
        image={PROFESSIONAL_PRODUCT_IMAGE}
      />

      <DigitalTechBand
        title={content["homepage.digitalTechSolutions.title"]}
        body={content["homepage.digitalTechSolutions.body"]}
        items={DIGITAL_TECH_ITEMS}
      />

      <PublishingBand
        title={content["homepage.publishing.title"]}
        body={content["homepage.publishing.body"]}
        items={PUBLISHING_ITEMS}
      />

      <LifestyleBand
        title={content["homepage.lifestyle.title"]}
        body={content["homepage.lifestyle.body"]}
        item={LIFESTYLE_ITEM}
        image={LIFESTYLE_IMAGE}
      />

      {testimonials.length > 0 && (
        <Wrap as="section" className="py-12">
          <SectionHead title={content["homepage.testimonials.title"]} />
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
            {testimonials.map((testimonial) => (
              <figure key={testimonial.id} className="m-0 rounded-tile bg-tile p-6 inset-ring inset-ring-card-edge">
                <Stars rating={testimonial.rating ?? 5} />
                <blockquote className="mt-3.5 text-base leading-[1.55]">{testimonial.quote}</blockquote>
                <figcaption className="mt-4 text-sm font-bold">{testimonial.authorName}</figcaption>
              </figure>
            ))}
          </div>
        </Wrap>
      )}

      <Newsletter
        title={content["homepage.newsletter.title"]}
        body={content["homepage.newsletter.body"]}
        placeholder={content["homepage.newsletter.placeholder"]}
        buttonLabel={content["homepage.newsletter.buttonLabel"]}
      />

      {faqs.length > 0 && (
        <Wrap as="section" className="py-12">
          <SectionHead title={content["homepage.faq.title"]} />
          <FaqList items={faqs} />
        </Wrap>
      )}
    </>
  );
}
