"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@repo/auth/client";
import { buttonClass } from "@/components/primitives";
import { AuthShell, Field, SwitchLink } from "@/components/auth/auth-parts";
import { type FieldErrors, type ForgotPasswordValues, fieldErrors, forgotPasswordSchema } from "@/lib/auth-schemas";

/**
 * Sends the storefront project's "Reset password" email. Its link lands on
 * app/auth/confirm, which signs the customer in and opens /reset-password.
 * The answer is the same whether or not the address has an account, so the
 * form can't be used to find out who shops here.
 */
function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const expired = searchParams.get("notice") === "link-expired";

  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors<ForgotPasswordValues>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});

    setLoading(true);
    const supabase = createClient();
    const { error: authError } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
    setLoading(false);
    if (authError?.status === 429 || authError?.code === "over_email_send_rate_limit") {
      setError("Too many requests. Please wait a few minutes and try again.");
      return;
    }
    setSent(true);
  }

  return (
    <AuthShell
      heading="Forgot your password?"
      title="Reset your password"
      footer={
        <>
          Remembered it?{" "}
          <SwitchLink href="/sign-in" next="/account/library">
            Sign in instead
          </SwitchLink>
        </>
      }
    >
      {sent ? (
        <div className="grid gap-3 text-[15px] leading-relaxed text-ink-muted">
          <p>
            If <span className="font-bold text-ink">{email}</span> has an account with us, a link to reset your password
            is on its way.
          </p>
          <p className="text-sm">It can take a minute or two to arrive. If you can&apos;t find it, check your spam folder.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {expired && (
            <p role="status" className="text-sm font-bold text-sale">
              That link has expired or has already been used. Ask for a new one below.
            </p>
          )}
          <p className="text-[15px] leading-relaxed text-ink-muted">
            Enter the email you sign in with and we&apos;ll send you a link to choose a new password.
          </p>
          <Field
            id="email"
            label="Email"
            type="email"
            value={email}
            onChange={(value) => {
              setEmail(value);
              setErrors({});
            }}
            placeholder="you@example.com"
            autoComplete="email"
            error={errors.email}
          />
          {error && <p className="text-sm font-bold text-sale">{error}</p>}
          <button type="submit" disabled={loading} className={buttonClass("primary", "lg", "w-full")}>
            {loading ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <ForgotPasswordForm />
    </Suspense>
  );
}
