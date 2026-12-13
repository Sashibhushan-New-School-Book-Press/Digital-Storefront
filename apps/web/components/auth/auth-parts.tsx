"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@repo/ui/utils";
import { Callout, CheckList, Wrap } from "@/components/primitives";
import { PASSWORD_RULES } from "@/lib/auth-schemas";

// Shared by app/sign-in, app/sign-up, app/forgot-password and
// app/reset-password. Email and password only: Google sign-in was removed
// on purpose. The benefits column is there to earn the account rather
// than assume it.

const BENEFITS = [
  "Re-download every e-book you've bought, on any device",
  "Track orders and shipments without digging through email",
  "Follow your self-publishing projects and royalty balance",
];

export type AuthMode = "sign-in" | "sign-up";

export function AuthShell({
  heading,
  title,
  children,
  footer,
}: {
  heading: string;
  title: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <Wrap className="py-12 pb-20">
      <div className="mx-auto grid max-w-[880px] gap-10 lg:grid-cols-2">
        <div className="hidden lg:block">
          <Callout>Your account</Callout>
          <h2 className="mt-4 text-[32px]">{heading}</h2>
          <p className="mt-3 text-[17px] leading-[1.55] text-ink-muted">
            One account covers the shop, your digital library and — if you publish with us — your royalty ledger.
          </p>
          <CheckList className="mt-6" items={BENEFITS} />
        </div>

        <div>
          <div className="rounded-tile bg-ground p-6 inset-ring inset-ring-line">
            <h1 className="text-center text-[26px]">{title}</h1>
            <div className="mt-6">{children}</div>
            <p className="mt-6 text-center text-sm text-ink-muted">{footer}</p>
          </div>
        </div>
      </div>
    </Wrap>
  );
}

/** "Already a customer?" / "Not a registered customer?" — carries `next` across so checkout still resumes. */
export function SwitchLink({ href, next, children }: { href: string; next: string; children: React.ReactNode }) {
  const target = next === "/account/library" ? href : `${href}?next=${encodeURIComponent(next)}`;
  return (
    <Link href={target} className="font-bold text-ink underline underline-offset-2 hover:no-underline">
      {children}
    </Link>
  );
}

/**
 * Supabase's raw messages can reveal whether an address is registered
 * ("User already registered") and leak internals; show a fixed set instead.
 */
export function friendlyAuthError(error: { message: string; status?: number; code?: string }, mode: AuthMode): string {
  const code = error.code ?? "";
  if (error.status === 429 || code === "over_request_rate_limit" || code === "over_email_send_rate_limit") {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  if (code === "weak_password") return "Choose a stronger password — at least 8 characters, not a common one.";
  if (code === "email_not_confirmed") {
    return "Please confirm your email first. Open the link we sent you when you created your account.";
  }
  if (mode === "sign-up") return "We couldn't create that account. Check the details, or sign in if you already have one.";
  return "That email and password don't match. Please try again.";
}

/**
 * A labelled input with its validation message. `type="password"` adds an
 * eye button that shows or hides what was typed; it starts hidden.
 */
export function Field({
  id,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  minLength,
  maxLength,
  error,
}: {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  /** A validation message for this field, from `fieldErrors()` in lib/auth-schemas.ts. */
  error?: string;
}) {
  const errorId = `${id}-error`;
  const isPassword = type === "password";
  const [revealed, setRevealed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Hidden again whenever the form is sent, so the browser never sees the
  // password in a plain text box and keeps it in its form history.
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!isPassword || !form) return;
    const hide = () => setRevealed(false);
    form.addEventListener("submit", hide);
    return () => form.removeEventListener("submit", hide);
  }, [isPassword]);

  const input = (
    <input
      ref={inputRef}
      id={id}
      name={id}
      type={isPassword && revealed ? "text" : type}
      required
      autoComplete={autoComplete}
      minLength={minLength}
      maxLength={maxLength}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className={cn(
        "h-12 w-full rounded-btn border-2 bg-ground px-3.5 text-[15px] focus:border-ink focus:outline-none",
        error ? "border-sale" : "border-line-strong",
        // Room for the eye, and Edge's own reveal button hidden so there aren't two.
        isPassword && "pr-12 [&::-ms-reveal]:hidden"
      )}
    />
  );

  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className="caps text-ink-muted">
        {label}
      </label>
      {isPassword ? (
        <div className="relative">
          {input}
          {/* The name is fixed and aria-pressed carries the state, which screen
              readers announce on every press. The name is text, not
              aria-label, so getByLabel("Password") still finds only the input. */}
          <button
            type="button"
            aria-controls={id}
            aria-pressed={revealed}
            onClick={() => setRevealed((shown) => !shown)}
            // A mouse click leaves the caret in the input; Tab still reaches it.
            onMouseDown={(event) => event.preventDefault()}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-btn text-ink-muted transition-colors hover:text-ink"
          >
            {revealed ? (
              <EyeOff aria-hidden className="h-5 w-5" strokeWidth={1.9} />
            ) : (
              <Eye aria-hidden className="h-5 w-5" strokeWidth={1.9} />
            )}
            <span className="sr-only">Show password</span>
          </button>
        </div>
      ) : (
        input
      )}
      {error && (
        <p id={errorId} className="text-sm font-bold text-sale">
          {error}
        </p>
      )}
    </div>
  );
}

/** Ticks each PASSWORD_RULES entry off as the customer types. */
export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul aria-label="Password requirements" className="-mt-2 grid gap-1 text-sm sm:grid-cols-2">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.label} className={`flex gap-2 ${met ? "text-ok" : "text-ink-muted"}`}>
            <span aria-hidden className="w-3 font-bold">
              {met ? "✓" : "•"}
            </span>
            {rule.label}
            <span className="sr-only">{met ? " (done)" : " (not yet)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
