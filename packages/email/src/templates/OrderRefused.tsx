import { orderLink, orderRef as toRef, rupees } from "../brand";
import { CTA, EmailLayout, P } from "./layout";

interface OrderRefusedProps {
  orderId: string;
  /** What's owed back: 0 for cash on delivery, which hadn't been paid. */
  refundCents: number;
  /** Only the printed items were refused: an e-book in the order stays in My Library. */
  keepsEbook: boolean;
}

/** S4: staff clicked Deny on a new order (apps/admin `moveSalesOrder`). */
export function OrderRefused({ orderId, refundCents, keepsEbook }: OrderRefusedProps) {
  const ref = toRef(orderId);
  return (
    <EmailLayout preview={`We couldn't accept your order ${ref}.`} heading={`Order ${ref} couldn't be accepted`}>
      <P>
        {keepsEbook
          ? `We're sorry, we couldn't accept your order ${ref}, and its printed items have been cancelled.`
          : `We're sorry, we couldn't accept your order ${ref}, and it has been cancelled.`}
      </P>
      {keepsEbook && <P>Your e-book stays in My Library.</P>}
      {refundCents > 0 && (
        <P>
          A refund of {rupees(refundCents)} will be sent to your original payment method. We&apos;ll email you when
          it&apos;s on its way.
        </P>
      )}
      <CTA href={orderLink(orderId)}>View your order</CTA>
    </EmailLayout>
  );
}
