import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@repo/auth/server";
import { buttonClass } from "@/components/primitives";
import { AuthShell } from "@/components/auth/auth-parts";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Choose a new password" };

/**
 * Where a password-reset link ends up: app/auth/confirm has already checked
 * the link and signed the customer in, so the session is the proof. Without
 * one (the link was never opened, or it expired), there's nothing to reset.
 */
export default async function ResetPasswordPage() {
  const user = await getCurrentUser();

  return (
    <AuthShell
      heading="Choose a new password."
      title="Choose a new password"
      footer={
        <Link href="/sign-in" className="font-bold text-ink underline underline-offset-2 hover:no-underline">
          Back to sign in
        </Link>
      }
    >
      {user ? (
        <ResetPasswordForm />
      ) : (
        <div className="grid gap-4 text-[15px] leading-relaxed text-ink-muted">
          <p>This link is invalid or has expired. Ask for a new one and use it within the hour.</p>
          <Link href="/forgot-password" className={buttonClass("primary", "lg", "w-full")}>
            Send a new link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
