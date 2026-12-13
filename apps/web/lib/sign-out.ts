"use client";
import { createClient } from "@repo/auth/client";
import { useCartStore } from "@/lib/cart-store";
import { useCheckoutStore } from "@/lib/checkout-store";

/**
 * Signs the customer out and loads `destination` as a fresh page, so
 * nothing this browser held for the account outlives the session.
 *
 * - The cart (localStorage) and checkout details (sessionStorage) are
 *   emptied and their keys removed. Both stay with the account, which
 *   keeps its own copy of the cart.
 * - The full page load drops everything kept in memory: Next's router
 *   cache, which would otherwise bring an account page back on Back,
 *   TanStack Query, the wishlist and any form state.
 * - `replace` takes the signed-in page out of the tab's history.
 *
 * Public HTTP-cached files (covers, scripts) are kept: they hold nothing
 * of the account's. Per-user data is never cached on the server (root
 * CLAUDE.md), so there's nothing there to expire.
 */
export async function signOutAndReload(destination: string, scope: "global" | "local" = "global"): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.auth.signOut({ scope });
  // Revoking the session on the server failed (offline, say): still drop it
  // from this browser, so the reload doesn't land signed in.
  if (error) await supabase.auth.signOut({ scope: "local" });

  useCartStore.getState().replace([], null);
  useCartStore.persist.clearStorage();
  useCheckoutStore.getState().clear();
  useCheckoutStore.persist.clearStorage();

  window.location.replace(destination);
}
