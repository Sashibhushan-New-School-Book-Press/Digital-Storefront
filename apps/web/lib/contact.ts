/**
 * Links for the floating contact buttons, one per kind of device.
 *
 * Phones and tablets ("mobile") use the device's own apps:
 * - Email is a `mailto:` link, which opens the default mail app's compose
 *   screen.
 * - WhatsApp is https://wa.me/<number>, WhatsApp's documented click-to-chat
 *   link. With the app installed it opens straight to the chat; without it,
 *   it lands on WhatsApp's download page instead of failing silently.
 *
 * Desktops use what the owner chose:
 * - Email is Gmail's compose screen in a new tab, with "To" filled in.
 *   A site can't know which webmail a visitor uses, so Gmail is a fixed
 *   choice: visitors on other webmail land on a Gmail sign-in page.
 * - WhatsApp is a `whatsapp://send` link, so the browser shows its own
 *   "Open WhatsApp?" prompt for WhatsApp Desktop. On a PC without the app
 *   the click does nothing: an accepted trade-off.
 */

import { isHttpsUrl } from "@repo/security/href";

export type DeviceLinks = { mobile: string; desktop: string };

/**
 * wa.me and whatsapp:// want country code + number, digits only: no `+`,
 * spaces, dashes or leading zeros. So "+91 98765-43210" becomes
 * "919876543210". Null when that can't be a real international number.
 */
function whatsAppDigits(number: string | undefined | null): string | null {
  const digits = (number ?? "").replace(/\D/g, "").replace(/^0+/, "");
  // E.164 allows at most 15 digits; anything under 8 can't carry a country code.
  return digits.length < 8 || digits.length > 15 ? null : digits;
}

/** `https://wa.me/<digits>`, or null when `number` isn't a usable international number. */
export function whatsAppUrl(number: string | undefined | null, text?: string): string | null {
  const digits = whatsAppDigits(number);
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** `whatsapp://send?phone=<digits>`, which opens WhatsApp Desktop; null like `whatsAppUrl`. */
export function whatsAppAppUrl(number: string | undefined | null, text?: string): string | null {
  const digits = whatsAppDigits(number);
  if (!digits) return null;
  return `whatsapp://send?phone=${digits}${text ? `&text=${encodeURIComponent(text)}` : ""}`;
}

/** The trimmed address, or null for a blank or malformed one. */
function emailAddress(email: string | undefined | null): string | null {
  const address = (email ?? "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? address : null;
}

/** `mailto:` link, or null for a blank or malformed address. */
export function mailtoUrl(email: string | undefined | null, subject?: string): string | null {
  const address = emailAddress(email);
  if (!address) return null;
  return `mailto:${address}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
}

/** Gmail's full-page compose screen with "To" (and the subject) filled in; null like `mailtoUrl`. */
export function gmailComposeUrl(email: string | undefined | null, subject?: string): string | null {
  const address = emailAddress(email);
  if (!address) return null;
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(address)}${
    subject ? `&su=${encodeURIComponent(subject)}` : ""
  }`;
}

/** Both WhatsApp links, or null when the number is unusable (the button then hides). */
export function whatsAppLinks(number: string | undefined | null, text?: string): DeviceLinks | null {
  const mobile = whatsAppUrl(number, text);
  const desktop = whatsAppAppUrl(number, text);
  return mobile && desktop ? { mobile, desktop } : null;
}

/** Both email links, or null when the address is unusable (the button then hides). */
export function emailLinks(email: string | undefined | null, subject?: string): DeviceLinks | null {
  const mobile = mailtoUrl(email, subject);
  const desktop = gmailComposeUrl(email, subject);
  return mobile && desktop ? { mobile, desktop } : null;
}

// Tablets count as mobile: they have a default mail app and the WhatsApp app.
// "Mobi" also covers Firefox, Opera and Edge on phones.
const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobi|Opera Mini|IEMobile|BlackBerry|webOS|Silk|Kindle/i;

/**
 * Whether a request comes from a phone or tablet, judged on the server from
 * the User-Agent and Chromium's `Sec-CH-UA-Mobile` hint. Right for almost
 * every visitor, so the first HTML already has the right links. The one
 * device it can't spot is an iPad, which sends a Mac User-Agent:
 * `isMobileDevice` corrects that in the browser.
 */
export function isMobileRequest(userAgent: string | null, chUaMobile?: string | null): boolean {
  return chUaMobile === "?1" || MOBILE_UA.test(userAgent ?? "");
}

/**
 * The same check in the browser, which can also see touch support. That
 * catches iPadOS, whose "Macintosh" User-Agent comes from a device with a
 * touchscreen, which no Mac has.
 */
export function isMobileDevice(userAgent: string, maxTouchPoints: number): boolean {
  return MOBILE_UA.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/**
 * The social profiles from Site Settings (`socialLinks`, a JSON object of
 * name → URL), as `[name, url]` pairs. CMS-supplied, so only real https
 * links are kept. The footer renders these as links.
 */
export function socialLinkEntries(value: unknown): [string, string][] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value as Record<string, unknown>).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && isHttpsUrl(entry[1])
  );
}

/**
 * The same profiles as structured-data `sameAs` URLs: only links that name a
 * profile, so a bare `https://instagram.com` (the sample settings, a
 * half-filled form) isn't claimed as the business's own page.
 */
export function profileUrls(value: unknown): string[] {
  return socialLinkEntries(value)
    .map(([, href]) => href.trim())
    .filter((href) => new URL(href).pathname.replace(/\/+$/, "") !== "");
}
