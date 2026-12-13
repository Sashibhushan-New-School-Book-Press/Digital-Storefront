import { after, type NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@repo/auth/server";
import { sendWelcome } from "@repo/email";
import { safeNextPath } from "@repo/security/redirect";

/**
 * Where the links in the storefront project's two Supabase Auth emails land
 * (templates in packages/email/supabase/): `type=signup` confirms a new
 * customer's email, `type=recovery` starts a password reset. Verifying the
 * token here, on the server, signs the customer in on whatever device they
 * opened the email on.
 *
 * A confirmed sign-up gets the welcome email, once: a token works only once,
 * so a second click lands on the "link expired" notice instead.
 */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (!tokenHash || (type !== "signup" && type !== "recovery")) redirect("/sign-in?notice=link-expired");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error || !data.user) {
    redirect(type === "recovery" ? "/forgot-password?notice=link-expired" : "/sign-in?notice=link-expired");
  }

  if (type === "recovery") redirect("/reset-password");

  const { email, user_metadata: metadata } = data.user;
  if (email) {
    const name = typeof metadata?.name === "string" ? metadata.name : null;
    // After the redirect has gone, and best-effort: the account stands
    // whether or not the mail goes out, and nothing retries it.
    after(async () => {
      try {
        const { error: sendError } = await sendWelcome({ to: email, name });
        if (sendError) console.error("[auth] could not send the welcome email", sendError);
      } catch (sendError) {
        console.error("[auth] could not send the welcome email", sendError);
      }
    });
  }
  redirect(safeNextPath(request.nextUrl.searchParams.get("next"), "/"));
}
