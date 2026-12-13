"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@repo/auth/client";
import { buttonClass } from "@/components/primitives";
import { Field, PasswordChecklist } from "@/components/auth/auth-parts";
import {
  type FieldErrors,
  type ResetPasswordValues,
  PASSWORD_MIN_LENGTH,
  fieldErrors,
  resetPasswordSchema,
} from "@/lib/auth-schemas";

/**
 * The form on app/reset-password. Saving signs the customer out everywhere,
 * so whoever knew the old password loses any session they had, then sends
 * them to sign in with the new one.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors<ResetPasswordValues>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const edit = (field: keyof ResetPasswordValues, set: (value: string) => void) => (value: string) => {
    set(value);
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});

    setLoading(true);
    const supabase = createClient();
    const { error: authError } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (authError) {
      setLoading(false);
      setError(
        authError.code === "weak_password"
          ? "That password is too common or has appeared in a data breach. Choose another."
          : authError.code === "same_password"
            ? "Choose a password you haven't used before."
            : "We couldn't change your password. Ask for a new link and try again."
      );
      return;
    }

    await supabase.auth.signOut({ scope: "global" });
    router.push("/sign-in?notice=password-updated");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <Field
        id="password"
        label="New password"
        type="password"
        value={password}
        onChange={edit("password", setPassword)}
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        error={errors.password}
      />
      <PasswordChecklist password={password} />
      <Field
        id="confirmPassword"
        label="Confirm new password"
        type="password"
        value={confirmPassword}
        onChange={edit("confirmPassword", setConfirmPassword)}
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        error={errors.confirmPassword}
      />
      {error && <p className="text-sm font-bold text-sale">{error}</p>}
      <button type="submit" disabled={loading} className={buttonClass("primary", "lg", "w-full")}>
        {loading ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
