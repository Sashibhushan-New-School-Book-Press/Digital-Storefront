"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import {
  ORDER_FACTS_INCLUDE,
  ORDER_SUMMARY_INCLUDE,
  REFUSED_BY_PRESS,
  getContent,
  hasOnlinePart,
  nextShipmentStatus,
  prisma,
  refusalRefundCents,
  returnStock,
  toOrderFacts,
  toOrderSummary,
  type ContentMap,
  type ShipmentStatus,
} from "@repo/database";
import { getCurrentStaff } from "@repo/auth/server";
import { assertRole, ORDER_WRITE_ROLES } from "@repo/auth/roles";
import { sendOrderProgress, sendOrderRefused, type OrderProgressStage } from "@repo/email";
import { stockReturnedTags } from "@repo/cache/tags";
import { revalidateStorefront } from "@/lib/storefront-cache";
import { ORDER_STATS_TAG } from "@/lib/admin-cache";
import { canMarkCashCollected } from "./cod";
import { customerEmailOf, emailAfterResponse } from "./customer";

const SHIPMENT_STATUSES = [
  "AWAITING_APPROVAL",
  "PROCESSING",
  "PREPARING",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const satisfies readonly ShipmentStatus[];

const orderIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

const moveSchema = z.object({
  orderId: orderIdSchema,
  // What the operator saw on screen. The update only lands while the order
  // is still there, so a double click or two staff on the same order can't
  // skip a step or refuse an order someone else just accepted.
  from: z.enum(SHIPMENT_STATUSES),
  move: z.enum(["accept", "deny", "advance"]),
  // Only for Processing → Shipping, where both are required: they feed the
  // customer's tracking link on My Orders and the "on its way" email.
  carrier: z.string().trim().max(60, "The courier name is too long").optional(),
  trackingNumber: z
    .string()
    .trim()
    .max(60, "The tracking number is too long")
    .regex(/^[A-Za-z0-9-]*$/, "The tracking number can only have letters, numbers and dashes — no spaces")
    .optional(),
});

export type MoveSalesOrderResult = { ok: true } | { ok: false; error: string };

/**
 * Moves the printed part of a sales order one step: Accept or Deny a new
 * order, then Processing → Preparing for dispatch → Shipping → Out for
 * delivery → Delivered. The customer is emailed at every step.
 *
 * Deny returns the order's printed copies to stock. If nothing in the order
 * was delivered online, the whole order is cancelled (`status` CANCELLED);
 * if it also held an e-book, only the parcel is — the e-book stays in the
 * customer's library. What a paid order is owed back is recorded as a
 * cancellation (`REFUSED_BY_PRESS`), so it shows under "Refunds to send";
 * staff still send the money by hand from the Razorpay dashboard.
 *
 * Moving to Shipping needs the courier and tracking number, saved on the
 * order and put in the customer's email.
 */
export async function moveSalesOrder(input: z.input<typeof moveSchema>): Promise<MoveSalesOrderResult> {
  const user = await getCurrentStaff();
  assertRole(user?.role, ORDER_WRITE_ROLES);

  const parsed = moveSchema.safeParse(input);
  if (!parsed.success) {
    const tracking = parsed.error.issues.find((issue) => issue.path[0] === "carrier" || issue.path[0] === "trackingNumber");
    return { ok: false, error: tracking?.message ?? "That change couldn't be made. Refresh the page and try again." };
  }
  const { orderId, from, move } = parsed.data;

  const to: ShipmentStatus | null =
    move === "deny"
      ? from === "AWAITING_APPROVAL"
        ? "CANCELLED"
        : null
      : move === "accept"
        ? from === "AWAITING_APPROVAL"
          ? "PROCESSING"
          : null
        : from === "AWAITING_APPROVAL"
          ? null
          : nextShipmentStatus(from);
  if (!to) return { ok: false, error: "That step isn't available for this order." };

  const carrier = parsed.data.carrier || null;
  const trackingNumber = parsed.data.trackingNumber || null;
  if (to === "SHIPPED" && (!carrier || !trackingNumber)) {
    return { ok: false, error: "To mark the order as shipping, fill in both the courier and the tracking number." };
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      status: true,
      guestEmail: true,
      shippingAddress: true,
      user: { select: { email: true } },
      items: { select: { fulfillmentType: true, includesEbook: true, cancellationId: true } },
    },
  });
  if (!order) return { ok: false, error: "This order no longer exists." };
  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    return { ok: false, error: "This order has already been cancelled." };
  }

  // Lines the customer already cancelled from My Orders are out of it:
  // their copies are back on the shelf and their e-book no longer counts.
  // (A cancellation landing after this read can't change the answer: it
  // either calls the parcel off, so the update below misses, or leaves a
  // print + e-book line standing, which is still delivered online.)
  const standing = order.items.filter((item) => item.cancellationId === null);
  const cancelWholeOrder = to === "CANCELLED" && !hasOnlinePart(standing);

  const outcome = await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, shipmentStatus: from },
      data: {
        shipmentStatus: to,
        ...(cancelWholeOrder && { status: "CANCELLED" }),
        ...(to === "SHIPPED" && { carrier, trackingNumber }),
        // The customer's return window counts from here.
        ...(to === "DELIVERED" && { deliveredAt: new Date() }),
      },
    });
    if (count !== 1) return null;
    if (to !== "CANCELLED") return { restocked: [], refundCents: 0 };

    // Read now that the update above holds the order's row lock — a
    // customer's cancellation takes that lock too — so lines and refunds
    // their cancellation has already settled aren't counted twice.
    const facts = toOrderFacts(await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: ORDER_FACTS_INCLUDE }), new Set());
    const refundCents = refusalRefundCents(facts);
    if (refundCents > 0) {
      await tx.orderCancellation.create({ data: { orderId, reason: REFUSED_BY_PRESS, refundCents } });
    }

    // Checkout took these copies off the shelf; a refused parcel puts them
    // back. (An item staff only started counting after the order was placed
    // gains copies it never lost — the same trade-off checkout makes.)
    const lines = await tx.orderItem.findMany({
      where: { orderId, fulfillmentType: "SHIP", cancellationId: null },
      select: { productId: true, bookFormat: true, quantity: true, product: { select: { slug: true, productLine: true, type: true } } },
    });
    await returnStock(
      tx,
      lines.map(({ productId, bookFormat, quantity }) => ({ productId, bookFormat, quantity }))
    );
    return { restocked: lines, refundCents };
  });
  if (!outcome) return { ok: false, error: "Someone else has just updated this order. The list has been refreshed." };

  await prisma.auditLog.create({
    data: {
      actorId: user!.id,
      actorEmail: user!.email,
      action: move === "advance" ? "sales_order.status_changed" : `sales_order.${move === "accept" ? "accepted" : "denied"}`,
      entity: "Order",
      entityId: orderId,
      diff: {
        shipmentStatus: { from, to },
        ...(cancelWholeOrder && { status: { from: order.status, to: "CANCELLED" } }),
        ...(to === "SHIPPED" && { carrier, trackingNumber }),
        ...(outcome.refundCents > 0 && { refundCents: outcome.refundCents }),
      },
    },
  });

  const recipient = customerEmailOf(order);
  const stage = PROGRESS_STAGE[to];
  if (recipient && to === "CANCELLED") {
    emailAfterResponse("order-refused", () =>
      sendOrderRefused({ to: recipient, orderId, refundCents: outcome.refundCents, keepsEbook: !cancelWholeOrder })
    );
  } else if (recipient && stage) {
    emailAfterResponse(`order-${stage}`, async () => {
      // "Order confirmed" repeats the order; "Delivered" says how long returns stay open.
      const summary =
        stage === "accepted"
          ? toOrderSummary(await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: ORDER_SUMMARY_INCLUDE }))
          : null;
      const returnWindowDays = stage === "delivered" ? returnWindowDaysOf(await getContent()) : null;
      return sendOrderProgress({ to: recipient, orderId, stage, summary, carrier, trackingNumber, returnWindowDays });
    });
  }

  revalidatePath("/supply/sales-orders");
  revalidatePath("/");
  // The dashboard's cached revenue and order figures.
  revalidateTag(ORDER_STATS_TAG, { expire: 0 });
  // Returned copies change what the storefront shows as in stock.
  if (outcome.restocked.length) revalidateStorefront(stockReturnedTags(outcome.restocked.map((item) => item.product)));
  return { ok: true };
}

/** Which customer email each step the parcel moves to sends. */
const PROGRESS_STAGE: Partial<Record<ShipmentStatus, OrderProgressStage>> = {
  PROCESSING: "accepted",
  PREPARING: "preparing",
  SHIPPED: "shipped",
  OUT_FOR_DELIVERY: "out_for_delivery",
  DELIVERED: "delivered",
};

/** `policies.returnWindowDays`, read the way apps/web's policy pages read it. */
function returnWindowDaysOf(content: ContentMap): number {
  const days = Number.parseInt(content["policies.returnWindowDays"], 10);
  return Number.isFinite(days) && days > 0 ? days : 7;
}

/**
 * Cash on delivery: the courier has handed over (or remitted) the cash.
 * Sets the order's Payment to CAPTURED, which ticks "Payment received" on
 * the customer's timeline. Online payments never come through here — only
 * apps/web's `settleOrderPayment` marks those paid.
 */
export async function markCashCollected(input: { orderId: string }): Promise<MoveSalesOrderResult> {
  const user = await getCurrentStaff();
  assertRole(user?.role, ORDER_WRITE_ROLES);

  const orderId = orderIdSchema.safeParse(input.orderId);
  if (!orderId.success) return { ok: false, error: "That change couldn't be made. Refresh the page and try again." };

  const order = await prisma.order.findUnique({
    where: { id: orderId.data },
    select: { status: true, shipmentStatus: true, payment: { select: { id: true, method: true, status: true, amountCents: true } } },
  });
  if (!order) return { ok: false, error: "This order no longer exists." };
  const payment = order.payment;
  if (!canMarkCashCollected(order) || !payment) {
    return {
      ok: false,
      error:
        payment?.method === "COD"
          ? "Cash can only be marked collected once the parcel has gone out, and only once."
          : "This order wasn't paid by cash on delivery.",
    };
  }

  const collected = await prisma.payment.updateMany({
    where: { id: payment.id, method: "COD", status: payment.status },
    data: { status: "CAPTURED" },
  });
  if (collected.count !== 1) return { ok: false, error: "Someone else has just updated this order. The list has been refreshed." };

  await prisma.auditLog.create({
    data: {
      actorId: user!.id,
      actorEmail: user!.email,
      action: "sales_order.cod_collected",
      entity: "Order",
      entityId: orderId.data,
      diff: { paymentStatus: { from: payment.status, to: "CAPTURED" }, amountCents: payment.amountCents },
    },
  });

  revalidatePath("/supply/sales-orders");
  revalidatePath("/");
  // The dashboard's cached revenue and order figures.
  revalidateTag(ORDER_STATS_TAG, { expire: 0 });
  return { ok: true };
}
