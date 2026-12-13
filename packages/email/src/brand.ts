/**
 * The name, sender and links every email uses. The wording is fixed in code
 * on purpose (not edited from the admin CMS), and the name is spelled the
 * way the Press asked for it in emails, which differs from
 * `SiteSettings.siteName`.
 */

export const BRAND = "Sashibhusan New School Book Press";

/** Set `EMAIL_FROM` in both apps; this default is the Press's real no-reply sender. */
export const FROM = process.env.EMAIL_FROM?.trim() || `${BRAND} <no-reply@sashibhusan.com>`;

/**
 * The storefront's public origin. Mirrors apps/web's `siteUrl()`: both apps
 * set `NEXT_PUBLIC_STOREFRONT_URL`; on Vercel without it, the project's
 * production domain; locally, the dev server. Only the origin is kept, so a
 * value with a path or a trailing slash still builds clean links.
 */
export function storefrontUrl(): string {
  const configured = originOf(process.env.NEXT_PUBLIC_STOREFRONT_URL);
  if (configured) return configured;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return originOf(`https://${vercel}`) ?? "http://localhost:3000";
  return "http://localhost:3000";
}

function originOf(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

/** An absolute link to a storefront page, e.g. `storeLink("/contact")`. */
export function storeLink(path: string): string {
  return `${storefrontUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** My Orders with this order's pop-up already open (apps/web reads `?order=`). */
export function orderLink(orderId: string): string {
  return storeLink(`/account/orders?order=${encodeURIComponent(orderId)}`);
}

/** The short order number customers see on My Orders and staff see on Sales Orders. */
export function orderRef(orderId: string): string {
  return `#${orderId.slice(-5)}`;
}

/**
 * The email header logo, a 600 × 53 copy of the Press's logo served from the
 * storefront. Only over https: a mail client won't load anything else, so
 * locally the header falls back to the name in text.
 */
export function logoUrl(): string | null {
  const origin = storefrontUrl();
  return origin.startsWith("https://") ? `${origin}/email-logo.jpg` : null;
}

/** "₹1,250" or "₹1,250.50", the way the storefront shows money. */
export function rupees(cents: number): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}
