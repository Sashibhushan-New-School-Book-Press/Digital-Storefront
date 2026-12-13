import { Link, Text } from "@react-email/components";
import { BRAND } from "../brand";
import { CTA, EmailLayout, P, staffColor } from "./layout";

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
      <P audience="staff">Hello {name},</P>
      <P audience="staff">You have been invited to join the {BRAND} admin.</P>
      <CTA href={inviteUrl} audience="staff">Create your account</CTA>
      <P muted audience="staff">This link works once and expires in {duration(expiresInMinutes)}. If it expires, ask for a new invite.</P>
      <Text style={{ margin: "16px 0 0", fontSize: "12px", lineHeight: "1.6", color: staffColor.muted, wordBreak: "break-all" }}>
        If the button doesn&apos;t work, paste this address into your browser:{" "}
        {/* A link of our own, so mail apps don't turn the address into a blue one. */}
        <Link href={inviteUrl} style={{ color: staffColor.ink, textDecoration: "underline" }}>
          {inviteUrl}
        </Link>
      </Text>
    </EmailLayout>
  );
}
