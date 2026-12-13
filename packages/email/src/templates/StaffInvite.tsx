import { Text } from "@react-email/components";
import { BRAND } from "../brand";
import { CTA, EmailLayout, P, color } from "./layout";

interface StaffInviteProps {
  name: string;
  inviteUrl: string;
  expiresInMinutes: number;
}

function duration(minutes: number): string {
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }
  return `${minutes} minutes`;
}

/** A1: the Owner invited someone (apps/admin `inviteStaff`, `resendStaffInvite`). */
export function StaffInvite({ name, inviteUrl, expiresInMinutes }: StaffInviteProps) {
  return (
    <EmailLayout preview={`You've been invited to join the ${BRAND} admin.`} heading="You're invited" audience="staff">
      <P>Hello {name},</P>
      <P>You have been invited to join the {BRAND} admin.</P>
      <CTA href={inviteUrl}>Create your account</CTA>
      <P muted>This link works once and expires in {duration(expiresInMinutes)}. If it expires, ask for a new invite.</P>
      <Text style={{ margin: "16px 0 0", fontSize: "12px", lineHeight: "1.6", color: color.muted, wordBreak: "break-all" }}>
        If the button doesn&apos;t work, paste this address into your browser: {inviteUrl}
      </Text>
    </EmailLayout>
  );
}
