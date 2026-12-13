import { BRAND } from "../brand";
import { CTA, EmailLayout, P } from "./layout";

interface StaffRoleChangedProps {
  name?: string | null;
  /** The admin's own labels: "Read-only", "Support", "Editor", "Owner". */
  fromRole: string;
  toRole: string;
  /** The admin's sign-in page, when the new role lets them in. */
  signInUrl?: string | null;
}

/** A2: the Owner changed someone's role (apps/admin `changeStaffRole`). */
export function StaffRoleChanged({ name, fromRole, toRole, signInUrl }: StaffRoleChangedProps) {
  return (
    <EmailLayout preview={`Your role has been changed to ${toRole}.`} heading="Your admin role has changed" audience="staff">
      {name && <P audience="staff">Hello {name},</P>}
      <P audience="staff">
        Update from the {BRAND} admin. Your role has been changed from {fromRole} to {toRole}.
      </P>
      {signInUrl && <CTA href={signInUrl} audience="staff">Sign in to the admin</CTA>}
    </EmailLayout>
  );
}
