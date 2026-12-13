import { orderLink, orderRef as toRef, rupees } from "../brand";
import { CTA, EmailLayout, ItemList, Note, P } from "./layout";

export type ReturnUpdateStage = "requested" | "approved" | "rejected" | "completed";

interface ReturnUpdateProps {
  stage: ReturnUpdateStage;
  orderId: string;
  /** "Title (Paperback) × 2" — what's going back. */
  items: string[];
  refundCents: number;
  /** Paid in cash: the refund goes by bank transfer or UPI to an account the customer gives us. */
  cashOnDelivery: boolean;
  /** What staff wrote: how the parcel comes back, or why the return was refused. */
  staffNote?: string | null;
}

export const RETURN_HEADING: Record<ReturnUpdateStage, string> = {
  requested: "We've got your return request",
  approved: "Your return is approved",
  rejected: "We couldn't accept your return",
  completed: "Your return is complete",
};

/** Each step of a return, from My Orders (requested) and apps/admin `decideReturn` (the rest). */
export function ReturnUpdate({ stage, orderId, items, refundCents, cashOnDelivery, staffNote }: ReturnUpdateProps) {
  const ref = toRef(orderId);
  const refundRoute = cashOnDelivery
    ? "by bank transfer or UPI — we'll contact you for the account to send it to"
    : "to your original payment method";
  return (
    <EmailLayout preview={`${RETURN_HEADING[stage]} (order ${ref}).`} heading={RETURN_HEADING[stage]}>
      <P>Order {ref}:</P>
      <ItemList items={items} />
      {stage === "requested" && (
        <P>
          Our team will look at it and email you how to send it back. Please keep printed items in their unopened
          packaging — we can only accept them that way.
        </P>
      )}
      {stage === "approved" && (
        <P>
          Please send the items back in their unopened packaging. Once they reach us and we&apos;ve checked them, we&apos;ll
          refund {rupees(refundCents)} {refundRoute}.
        </P>
      )}
      {stage === "rejected" && <P>The items stay yours, and nothing will be refunded.</P>}
      {stage === "completed" && (
        <P>
          {refundCents > 0
            ? `We've received your return. ${rupees(refundCents)} will be refunded ${refundRoute} within 5–7 working days.`
            : "We've received your return."}
        </P>
      )}
      {staffNote && (
        <Note>
          <P>{staffNote}</P>
        </Note>
      )}
      <CTA href={orderLink(orderId)}>View your order</CTA>
    </EmailLayout>
  );
}
