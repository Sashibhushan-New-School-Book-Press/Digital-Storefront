import { BRAND } from "../brand";
import { EmailLayout, P } from "./layout";

/** A3: the Owner removed someone's staff account (apps/admin `removeStaff`). */
export function StaffRemoved({ name }: { name?: string | null }) {
  return (
    <EmailLayout preview={`Your access to the ${BRAND} admin has been revoked.`} heading="Your admin access has been removed" audience="staff">
      {name && <P audience="staff">Hello {name},</P>}
      <P audience="staff">
        Your access to the {BRAND} admin has been revoked. You can no longer sign in to the portal, as your staff
        account and sign-in have been deleted. Thank you.
      </P>
    </EmailLayout>
  );
}
