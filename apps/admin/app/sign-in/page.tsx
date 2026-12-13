"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@repo/auth/client";
import { buttonClass, ErrorBanner, TextField } from "@/components/ui";
import { safeNextPath } from "@repo/security/redirect";

// Staff sign-in — authenticates against apps/admin's OWN dedicated Supabase
// project (NEXT_PUBLIC_AUTH_SUPABASE_*, resolved in packages/auth), separate
// from the storefront's. A storefront customer account cannot sign in here:
// that identity simply doesn't exist in this project.
//
// No sign-up here, by design (see apps/admin/CLAUDE.md, "Staff access is
// Owner-granted, not self-service"): every staff account is created by an
// Owner from Staff & roles, never by someone showing up at this form. Email
// sign-ups are also disabled on the auth project itself. Email and password
// only: Google sign-in was removed on purpose.

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Attacker-controllable: only ever a same-origin path (no open redirect).
  const next = safeNextPath(searchParams.get("next"), "/");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();

    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (authError) {
      setError(
        authError.status === 429
          ? "Too many attempts. Please wait a few minutes and try again."
          : "That email and password don't match. Please try again."
      );
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm py-16">
      <div className="rounded-tile border border-line bg-ground p-8">
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">Staff sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">For the Publisher and staff only.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <TextField
            label="Email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
          <div>
            <TextField
              label="Password"
              name="password"
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
            <Link href="/forgot-password" className="mt-2 inline-block text-[13px] font-semibold text-brand hover:underline">
              Forgot password?
            </Link>
          </div>

          <ErrorBanner message={error ?? undefined} />

          <button type="submit" disabled={loading} className={buttonClass("primary", "w-full")}>
            {loading ? "Please wait…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminSignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
