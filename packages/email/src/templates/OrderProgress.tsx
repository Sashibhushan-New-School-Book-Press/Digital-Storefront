import { orderLink, orderRef as toRef } from "../brand";
import { CTA, EmailLayout, Note, OrderSummaryBlock, P, type OrderSummary } from "./layout";

/** The parcel's steps after it's placed, each emailed as staff move it (apps/admin `moveSalesOrder`). */
export type OrderProgressStage = "accepted" | "preparing" | "shipped" | "out_for_delivery" | "delivered";

export const ORDER_PROGRESS_SUBJECT: Record<OrderProgressStage, (ref: string) => string> = {
  accepted: (ref) => `Order ${ref} confirmed`,
  preparing: (ref) => `Order ${ref} is being packed`,
  shipped: (ref) => `Order ${ref} has been shipped`,
  out_for_delivery: (ref) => `Order ${ref} is out for delivery`,
  delivered: (ref) => `Order ${ref} delivered`,
};

interface OrderProgressProps {
  stage: OrderProgressStage;
  orderId: string;
  /** Shown on "accepted". */
  summary?: OrderSummary | null;
  /** Shown on "shipped". */
  carrier?: string | null;
  trackingNumber?: string | null;
  /** Shown on "delivered": `policies.returnWindowDays`. */
  returnWindowDays?: number | null;
}

/** S3: Order confirmed, Preparing for dispatch, Shipped, Out for delivery, Delivered. */
export function OrderProgress({ stage, orderId, summary, carrier, trackingNumber, returnWindowDays }: OrderProgressProps) {
  const ref = toRef(orderId);
  const link = orderLink(orderId);
  const heading = ORDER_PROGRESS_SUBJECT[stage](ref);

  if (stage === "accepted") {
    return (
      <EmailLayout preview={`Your order ${ref} has been successfully accepted.`} heading={heading}>
        <P>
          Your order {ref} has been successfully accepted. If this wasn&apos;t you, or the order was placed by mistake, you
          can cancel it before it is dispatched.
        </P>
        <CTA href={link}>Cancel your order</CTA>
        {summary && <OrderSummaryBlock orderRef={ref} summary={summary} />}
      </EmailLayout>
    );
  }

  if (stage === "preparing") {
    return (
      <EmailLayout preview={`Your order ${ref} is being packed.`} heading={heading}>
        <P>Your order {ref} is being packed and prepared for dispatch. It can no longer be cancelled.</P>
        <CTA href={link}>View your order</CTA>
      </EmailLayout>
    );
  }

  if (stage === "shipped") {
    return (
      <EmailLayout preview={`Your order ${ref} has been shipped.`} heading={heading}>
        <P>Your order {ref} has been shipped.</P>
        {(carrier || trackingNumber) && (
          <Note>
            {carrier && <P>Courier: {carrier}</P>}
            {trackingNumber && <P>Tracking number: {trackingNumber}</P>}
          </Note>
        )}
        <CTA href={link}>Track your order</CTA>
      </EmailLayout>
    );
  }

  if (stage === "out_for_delivery") {
    return (
      <EmailLayout preview={`Your order ${ref} is out for delivery.`} heading={heading}>
        <P>Your order {ref} is out for delivery and will reach you soon.</P>
        <CTA href={link}>View your order</CTA>
      </EmailLayout>
    );
  }

  return (
    <EmailLayout preview={`Your order ${ref} has been successfully delivered.`} heading={heading}>
      <P>Your order {ref} has been successfully delivered. Thank you for shopping with us.</P>
      <P>Please share a review of your order. Your support means a lot to us.</P>
      <CTA href={link}>Review your order</CTA>
      {returnWindowDays != null && returnWindowDays > 0 && (
        <P muted>
          You can return eligible items within {returnWindowDays} {returnWindowDays === 1 ? "day" : "days"} from My Orders.
        </P>
      )}
    </EmailLayout>
  );
}
