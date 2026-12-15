import "server-only";
import { cache } from "react";
import { withFallback } from "@/lib/safe-fetch";
import { getCachedSiteSettings } from "@/lib/cms";
import { getPolicyDetails } from "@/lib/policies";
import { SAMPLE_SITE_SETTINGS } from "@/lib/sample-data";
import { siteUrl } from "@/lib/site-url";
import { profileUrls, whatsAppUrl } from "@/lib/contact";
import { isHttpsUrl } from "@repo/security/href";
import type { OrganizationFacts } from "@/lib/structured-data";

export interface SiteFacts extends OrganizationFacts {
  /** The one-line description: Site Settings' meta description, else its tagline. */
  description: string | null;
  tagline: string | null;
  /** `https://wa.me/<number>` from `WHATSAPP_NUMBER`, when it's set. */
  whatsAppUrl: string | null;
}

/**
 * Who the business is, for the machine-readable surfaces: the JSON-LD on
 * the homepage, About and Contact pages, `/llms.txt`, the Markdown homepage
 * and the in-browser agent tools. Merged once per request from Site
 * Settings and the policy details (which add the registered name), so each
 * surface quotes the same name, address and contacts as the footer and the
 * Contact page.
 */
export const getSiteFacts = cache(async (): Promise<SiteFacts> => {
  const [settings, policy] = await Promise.all([
    withFallback(() => getCachedSiteSettings(), SAMPLE_SITE_SETTINGS),
    getPolicyDetails(),
  ]);
  const baseUrl = siteUrl();
  const text = (value: string | null | undefined) => value?.trim() || null;

  return {
    baseUrl,
    name: settings.siteName,
    legalName: policy.legalName,
    description: text(settings.metaDescription) ?? text(settings.tagline),
    tagline: text(settings.tagline),
    logoUrl: isHttpsUrl(settings.logoUrl) ? settings.logoUrl! : `${baseUrl}/logo.svg`,
    email: policy.contactEmail,
    telephone: policy.contactPhone,
    address: policy.address,
    sameAs: profileUrls(settings.socialLinks),
    whatsAppUrl: whatsAppUrl(process.env.WHATSAPP_NUMBER),
  };
});
