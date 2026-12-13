/**
 * What an order email shows of the order (`OrderSummary` in @repo/email):
 * its lines, totals, payment and delivery address. Shared by apps/web (the
 * "placed" email) and apps/admin (the "confirmed" email) so both describe an
 * order the same way. Load the order with `ORDER_SUMMARY_INCLUDE`.
 */

import type { Prisma } from "@prisma/client";
import { bookFormatLabel } from "./book-formats";

export const ORDER_SUMMARY_INCLUDE = {
  items: {
    select: {
      quantity: true,
      unitPriceCents: true,
      bookFormat: true,
      includesEbook: true,
      fulfillmentType: true,
      cancellationId: true,
      product: { select: { title: true } },
    },
  },
  payment: { select: { method: true } },
} satisfies Prisma.OrderInclude;

export type OrderSummaryRow = Prisma.OrderGetPayload<{ include: typeof ORDER_SUMMARY_INCLUDE }>;

export interface OrderSummaryData {
  lines: { label: string; quantity: number; amountCents: number; cancelled: boolean }[];
  subtotalCents: number;
  discountCents: number;
  discountCode: string | null;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  paymentLabel: string | null;
  deliveryAddress: string[] | null;
  /** Something printed to dispatch. */
  hasParcel: boolean;
  /** An e-book, on its own or bundled with a printed copy. */
  hasEbook: boolean;
}

/** "Title (Paperback + E-book)", the way My Orders names a line. */
function lineLabel(item: OrderSummaryRow["items"][number]): string {
  const format = item.bookFormat ? bookFormatLabel(item.bookFormat) : null;
  if (!format) return item.product.title;
  const label = item.includesEbook && item.bookFormat !== "EBOOK" ? `${format} + E-book` : format;
  return `${item.product.title} (${label})`;
}

/** The checkout snapshot in `Order.shippingAddress`, as lines. Anything unrecognisable is left out. */
function addressLines(value: Prisma.JsonValue | null): string[] | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const text = (key: string) => (typeof record[key] === "string" ? (record[key] as string).trim() : "");
  if (!text("line1")) return null;
  const place = [...new Set([text("city"), text("district")].filter(Boolean))].join(", ");
  const region = [text("state"), text("postalCode")].filter(Boolean).join(" – ");
  return [text("name"), text("line1"), text("line2"), place, region].filter(Boolean);
}

export function toOrderSummary(order: OrderSummaryRow): OrderSummaryData {
  const method = order.payment?.method ?? null;
  return {
    lines: order.items.map((item) => ({
      label: lineLabel(item),
      quantity: item.quantity,
      amountCents: item.unitPriceCents * item.quantity,
      cancelled: item.cancellationId !== null,
    })),
    subtotalCents: order.subtotalCents,
    discountCents: order.discountCents,
    discountCode: order.discountCode,
    shippingCents: order.shippingCents,
    taxCents: order.taxCents,
    totalCents: order.totalCents,
    paymentLabel: method === "COD" ? "Cash on delivery" : method ? "Paid online" : null,
    deliveryAddress: order.items.some((item) => item.fulfillmentType === "SHIP") ? addressLines(order.shippingAddress) : null,
    hasParcel: order.items.some((item) => item.fulfillmentType === "SHIP"),
    hasEbook: order.items.some((item) => item.includesEbook),
  };
}
