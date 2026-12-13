import { orderLink, orderRef as toRef, rupees } from "../brand";
import { CTA, EmailLayout, P } from "./layout";

/** S5: staff recorded a refund as sent (apps/admin `markRefundSent`). */
export function RefundSent({ orderId, refundCents, cashOnDelivery }: { orderId: string; refundCents: number; cashOnDelivery: boolean }) {
  const ref = toRef(orderId);
  return (
    <EmailLayout preview={`We've sent a refund of ${rupees(refundCents)}.`} heading={`Refund sent for order ${ref}`}>
      <P>
        We&apos;ve sent a refund of {rupees(refundCents)} for your order {ref}.{" "}
        {cashOnDelivery ? "It has been sent by bank transfer or UPI." : "It can take 5–7 working days to show in your account."}
      </P>
      <CTA href={orderLink(orderId)}>View your order</CTA>
    </EmailLayout>
  );
}
