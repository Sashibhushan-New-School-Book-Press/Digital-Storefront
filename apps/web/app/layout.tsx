import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { getCachedSiteSettings } from "@/lib/cms";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ContactButtons } from "@/components/layout/contact-buttons";
import { AgentTools } from "@/components/layout/agent-tools";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { QueryProvider } from "@/components/layout/query-provider";
import { WishlistProvider } from "@/components/commerce/wishlist-provider";
import { CartSync } from "@/components/commerce/cart-sync";
import { getCurrentUser } from "@repo/auth/server";
import { withFallback } from "@/lib/safe-fetch";
import { SAMPLE_SITE_SETTINGS } from "@/lib/sample-data";
import { emailLinks, isMobileRequest, whatsAppLinks } from "@/lib/contact";
import { headers } from "next/headers";
import { siteUrl } from "@/lib/site-url";

// Graphik is the reference face and isn't licensed here; Inter is the
// closest grotesque available and the only weights the design uses are
// 400 and 700, so nothing else is loaded.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

// Admin-controlled via Settings > Site Settings in apps/admin. Falls back like
// every other caller: a failed read must not leave pages without a <title>.
export async function generateMetadata(): Promise<Metadata> {
  const settings = await withFallback(() => getCachedSiteSettings(), SAMPLE_SITE_SETTINGS);
  return {
    // Resolves each page's relative `alternates.canonical` (and Open Graph
    // URLs) against the public origin. A page sets its own canonical: one
    // here would be inherited by every page that didn't override it.
    metadataBase: new URL(siteUrl()),
    title: settings.metaTitle || settings.siteName,
    description: settings.metaDescription ?? undefined,
    openGraph: settings.ogImageUrl
      ? {
          title: settings.metaTitle || settings.siteName,
          description: settings.metaDescription ?? undefined,
          images: [settings.ogImageUrl],
        }
      : undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Per-request CSP nonce minted by proxy.ts. next-themes injects an inline
  // script to avoid a theme flash; it only runs if it carries this nonce.
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  // Who the cart and wishlist belong to. `cache()`d, so the header's own
  // lookup reuses it; re-read on sign-in's `router.refresh()` and on
  // sign-out's full page load.
  const user = await withFallback(() => getCurrentUser(), null);
  const userId = user?.id ?? null;
  // WhatsApp number from env (read at request time, so changing it needs no
  // rebuild); the email is the admin-managed Site Settings contact address.
  const settings = await withFallback(() => getCachedSiteSettings(), null);
  const whatsApp = whatsAppLinks(process.env.WHATSAPP_NUMBER, process.env.WHATSAPP_GREETING || undefined);
  const email = emailLinks(settings?.contactEmail, "Enquiry from the website");
  // Phone or tablet? Picks the buttons' links in the first HTML; the browser
  // re-checks (see ContactButtons).
  const mobileGuess = isMobileRequest(requestHeaders.get("user-agent"), requestHeaders.get("sec-ch-ua-mobile"));

  return (
    <html lang="en" data-scroll-behavior="smooth" className={inter.variable} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-page font-sans text-ink antialiased">
        <ThemeProvider nonce={nonce}>
          <QueryProvider>
            <CartSync userId={userId} />
            <WishlistProvider userId={userId}>
              <SiteHeader />
              <main className="flex-1">{children}</main>
              <SiteFooter />
              <ContactButtons whatsApp={whatsApp} email={email} mobileGuess={mobileGuess} />
              <AgentTools />
            </WishlistProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
