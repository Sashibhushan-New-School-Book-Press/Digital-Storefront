import { orderLink, orderRef as toRef, storeLink } from "../brand";
import { CTA, EmailLayout, OrderSummaryBlock, P, type OrderSummary } from "./layout";

interface OrderPlacedProps {
  orderId: string;
  summary: OrderSummary;
  /** Something printed to dispatch. */
  hasParcel: boolean;
  /** An e-book, on its own or with a printed copy — downloadable now. */
  hasEbook: boolean;
}

/**
 * S2: a cash-on-delivery order is placed, or an online payment succeeds.
 * An order with a parcel can be cancelled until it's packed; an e-book
 * until it's downloaded; a publishing service only by talking to the team.
 */
export function OrderPlaced({ orderId, summary, hasParcel, hasEbook }: OrderPlacedProps) {
  const ref = toRef(orderId);
  return (
    <EmailLayout preview={`Your order ${ref} has been successfully placed.`} heading={`Order ${ref} placed`}>
      <P>Your order {ref} has been successfully placed.</P>
      {hasParcel ? (
        <>
          <P>If this wasn&apos;t you, or the order was placed by mistake, you can cancel it before it is dispatched.</P>
          <CTA href={orderLink(orderId)}>Cancel your order</CTA>
        </>
      ) : (
        hasEbook && (
          <>
            <P>
              If this wasn&apos;t you, or the order was placed by mistake, you can cancel your e-book from My Orders as long
              as you haven&apos;t downloaded it.
            </P>
            <CTA href={orderLink(orderId)}>Cancel your order</CTA>
          </>
        )
      )}
      {hasEbook && (
        <>
          <P>Your e-book is ready to download in My Library.</P>
          <CTA href={storeLink("/account/library")} secondary>
            Go to My Library
          </CTA>
        </>
      )}
      <OrderSummaryBlock orderRef={ref} summary={summary} />
    </EmailLayout>
  );
}
