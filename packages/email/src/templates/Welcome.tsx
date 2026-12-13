import { BRAND, storeLink } from "../brand";
import { CTA, EmailLayout, P } from "./layout";

/** S1: sent once the customer has confirmed their email (apps/web `auth/confirm`). */
export function Welcome({ name }: { name?: string | null }) {
  return (
    <EmailLayout preview="Your account has been successfully created." heading={`Welcome to ${BRAND}`}>
      {name && <P>Hello {name},</P>}
      <P>Welcome to {BRAND}. Your account has been successfully created.</P>
      <CTA href={storeLink("/")}>Visit the store</CTA>
    </EmailLayout>
  );
}
