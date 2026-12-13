import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// Standard Next.js-safe Prisma singleton: avoids exhausting the connection
// pool from hot-reloading in dev, where every file save would otherwise
// instantiate a new PrismaClient.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Prisma 7 requires an explicit driver adapter at runtime — the schema no
// longer carries a connection string. Pooled (Supavisor), matching the app's
// runtime query pattern; migrations use DIRECT_URL via prisma.config.ts instead.
//
// Pool tuning: opening a connection to the Supabase pooler (TCP + TLS +
// SCRAM) costs ~2s from far-off regions, versus ~one round trip for a query
// on an open connection. `pg`'s default drops idle connections after 10s,
// so a visitor pausing between pages paid that handshake again on every
// parallel query. Keep them for 5 minutes, with TCP keep-alives so a NAT or
// the pooler doesn't silently drop them first. Idle-connection errors are
// already absorbed by the adapter's pool "error" listener.
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  idleTimeoutMillis: 5 * 60_000,
  keepAlive: true,
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Re-export Prisma's generated surface. Types go through `export type *` so
// they're fully erased at compile time; `@prisma/client` is a CommonJS module,
// and a bare `export *` from it forces the bundler (Turbopack) to emit runtime
// code that enumerates its exports and warns about it. Only `Prisma` is needed
// as a real runtime value (for `Prisma.JsonNull` and the error classes).
export type * from "@prisma/client";
export { Prisma } from "@prisma/client";

/**
 * SiteSettings is a singleton row — always read/written at this fixed id
 * rather than via findFirst, so both apps agree on "the" settings row
 * without a race on which one is "first".
 */
export const SITE_SETTINGS_ID = "singleton";

/** Fallback used until apps/admin's Site Settings screen has ever been saved. */
const DEFAULT_SITE_SETTINGS = {
  id: SITE_SETTINGS_ID,
  siteName: "Shashibhushan's New School Book Press",
  tagline: null as string | null,
  metaTitle: null as string | null,
  metaDescription: "Physical books, e-books, self-publishing, and e-book creation services.",
  ogImageUrl: null as string | null,
  logoUrl: null as string | null,
  contactEmail: null as string | null,
  contactPhone: null as string | null,
  addressLine: null as string | null,
  socialLinks: null as unknown,
  updatedAt: new Date(0),
};

/** Read the singleton SiteSettings row, or a sane default if admin hasn't saved one yet. */
export async function getSiteSettings() {
  const settings = await prisma.siteSettings.findUnique({ where: { id: SITE_SETTINGS_ID } });
  return settings ?? DEFAULT_SITE_SETTINGS;
}

// ── Admin-editable copy and pricing ─────────────────────────────────
// Both readers swallow database errors and fall back to the values this
// build shipped with. That's deliberate and matches apps/web's existing
// withFallback() posture: a storefront that renders last-known-good copy
// beats one that 500s because a settings row is missing.

export * from "./content";
export * from "./pricing";
export * from "./taxonomy";
export * from "./book-formats";
// Discount-code rules (validity, amount off), shared by the cart, checkout
// and apps/admin's Discount page.
export * from "./discounts";
// The demo book catalogue the seed writes and apps/web falls back to — one
// list of titles, so the storefront and the admin never disagree about
// what's in the shop.
export * from "./book-catalog";
// The sales-order lifecycle (online/offline parts, shipment steps), shared by
// apps/admin's Sales Orders page and the storefront's order tracking.
export * from "./shipment";
// Taking stock off the shelf for an order and putting it back when one is
// cancelled — by checkout in apps/web, by a refused sales order in apps/admin.
export * from "./stock";
// Customer cancellations and returns: what can still be called off or sent
// back, and what it refunds — My Orders in apps/web, Sales Orders in apps/admin.
export * from "./returns";
export * from "./downloads";
// What an order email shows of an order — apps/web's "placed" email and
// apps/admin's "confirmed" email.
export * from "./order-summary";

import { mergeContent, type ContentMap } from "./content";
import {
  DEFAULT_PRICING_CONFIG,
  PRICING_SETTINGS_ID,
  bpsToRate,
  type PricingConfig,
} from "./pricing";

/**
 * Every storefront copy string, with the Publisher's overrides applied.
 * Throws on a database error — for a caller that must not mistake an
 * outage for "nothing overridden", such as a cache, which would then keep
 * serving the defaults. Everyone else wants {@link getContent}.
 */
export async function loadContent(): Promise<ContentMap> {
  const rows = await prisma.contentBlock.findMany();
  return mergeContent(rows);
}

/** Every storefront copy string, with the Publisher's overrides applied; the shipped defaults if the database can't be read. */
export async function getContent(): Promise<ContentMap> {
  try {
    return await loadContent();
  } catch {
    return mergeContent([]);
  }
}

/** The pricing rules the Publisher controls; the shipped defaults if the database can't be read. */
export async function getPricingConfig(): Promise<PricingConfig> {
  try {
    return await loadPricingConfig();
  } catch {
    return DEFAULT_PRICING_CONFIG;
  }
}

/**
 * The pricing rules the Publisher controls, as one serializable object.
 * Throws on a database error, like {@link loadContent}; checkout and
 * everyone else call {@link getPricingConfig}.
 */
export async function loadPricingConfig(): Promise<PricingConfig> {
  const [settings, tiers] = await Promise.all([
    prisma.pricingSettings.findUnique({ where: { id: PRICING_SETTINGS_ID } }),
    prisma.classSetTier.findMany({ where: { isActive: true }, orderBy: { quantity: "asc" } }),
  ]);

  const base = settings
    ? {
        delivery: {
          freeOverCents: settings.freeDeliveryOverCents,
          expressFeeCents: settings.expressFeeCents,
          sameDayFeeCents: settings.sameDayFeeCents,
          standardEta: settings.standardEta,
          expressEta: settings.expressEta,
          sameDayEta: settings.sameDayEta,
        },
        bundleEbookAddCents: settings.bundleEbookAddCents,
        gstRates: {
          PHYSICAL_BOOK: 0,
          EBOOK: bpsToRate(settings.ebookGstBps),
          SERVICE_PACKAGE: bpsToRate(settings.serviceGstBps),
        },
        classSetBaseCents: settings.classSetBaseCents,
      }
    : {
        delivery: DEFAULT_PRICING_CONFIG.delivery,
        bundleEbookAddCents: DEFAULT_PRICING_CONFIG.bundleEbookAddCents,
        gstRates: DEFAULT_PRICING_CONFIG.gstRates,
        classSetBaseCents: DEFAULT_PRICING_CONFIG.classSetBaseCents,
      };

  return {
    ...base,
    // The single-copy tier is the price everything else is a discount off,
    // so it's synthesised rather than trusted to exist in the table — the
    // buy box indexes tier[0] and must never find it missing.
    classSetTiers: [
      { quantity: 1, discount: 0 },
      ...tiers
        .filter((tier) => tier.quantity > 1)
        .map((tier) => ({ quantity: tier.quantity, discount: bpsToRate(tier.discountBps) })),
    ],
  };
}
