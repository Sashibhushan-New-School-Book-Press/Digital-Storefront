import { after } from "next/server";
import type { Prisma } from "@repo/database";

/** The email typed at checkout, from the `shippingAddress` snapshot. */
export function shippingEmail(address: Prisma.JsonValue): string | null {
  if (address && typeof address === "object" && !Array.isArray(address) && typeof address.email === "string") {
    return address.email;
  }
  return null;
}

/** Where an order's emails go: the customer's account address, else the one typed at checkout. */
export function customerEmailOf(order: {
  user: { email: string } | null;
  guestEmail: string | null;
  shippingAddress: Prisma.JsonValue;
}): string | null {
  return order.user?.email ?? order.guestEmail ?? shippingEmail(order.shippingAddress);
}

/**
 * Sends a customer email after the response has gone, best-effort like every
 * email here: the change stands whether or not the mail goes out, a failure
 * is only logged, and nothing retries it.
 */
export function emailAfterResponse(what: string, send: () => Promise<{ error: unknown }>): void {
  after(async () => {
    try {
      const { error } = await send();
      if (error) console.error(`[sales-orders] could not send the ${what} email`, error);
    } catch (error) {
      console.error(`[sales-orders] could not send the ${what} email`, error);
    }
  });
}
