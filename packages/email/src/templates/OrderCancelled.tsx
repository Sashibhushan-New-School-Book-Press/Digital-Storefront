import { orderLink, orderRef as toRef, rupees } from "../brand";
import { CTA, EmailLayout, ItemList, P } from "./layout";

interface OrderCancelledProps {
  orderId: string;
  /** "Title (Paperback) × 2" — what was cancelled. */
  items: string[];
  /** True when something in the order is still coming (a downloaded e-book, a service). */
  partial: boolean;
  refundCents: number;
}

/** The customer cancelled from My Orders (apps/web `cancelOrder`). */
export function OrderCancelled({ orderId, items, partial, refundCents }: OrderCancelledProps) {
  const ref = toRef(orderId);
  const heading = partial ? "Part of your order is cancelled" : "Your order is cancelled";
  return (
    <EmailLayout preview={partial ? `Items cancelled from order ${ref}.` : `Order ${ref} is cancelled.`} heading={heading}>
      <P>As you asked, we&apos;ve cancelled {partial ? `these items from order ${ref}` : `order ${ref}`}:</P>
      <ItemList items={items} />
      <P>
        {refundCents > 0
          ? `${rupees(refundCents)} will be refunded to your original payment method within 5–7 working days. Your bank may take a few more days to show it.`
          : "Nothing was charged for these items, so there's nothing to refund."}
      </P>
      {partial && <P>Everything else in the order stays as it was.</P>}
      <CTA href={orderLink(orderId)}>View your order</CTA>
    </EmailLayout>
  );
}
