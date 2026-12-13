import "server-only";
import type { ReactElement } from "react";
import { Resend } from "resend";
import { BRAND, FROM, orderRef } from "./brand";
import { OrderCancelled } from "./templates/OrderCancelled";
import { OrderPlaced } from "./templates/OrderPlaced";
import { ORDER_PROGRESS_SUBJECT, OrderProgress, type OrderProgressStage } from "./templates/OrderProgress";
import { OrderRefused } from "./templates/OrderRefused";
import { ProjectStatusChanged } from "./templates/ProjectStatusChanged";
import { RefundSent } from "./templates/RefundSent";
import { ReturnUpdate, type ReturnUpdateStage } from "./templates/ReturnUpdate";
import { StaffInvite } from "./templates/StaffInvite";
import { StaffRemoved } from "./templates/StaffRemoved";
import { StaffRoleChanged } from "./templates/StaffRoleChanged";
import { Welcome } from "./templates/Welcome";
import type { OrderSummary } from "./templates/layout";

/**
 * Every email the two apps send. The wording is fixed here, not edited from
 * the admin CMS. Callers send best-effort: an email is never a reason to
 * fail the action that triggered it, and nothing retries one (no job queue).
 * Each sender returns Resend's `{ data, error }`; callers log `error`.
 *
 * Two emails aren't here: the sign-up confirmation and the password reset
 * are sent by Supabase Auth itself, from the templates in ../supabase/.
 */

// Built lazily, not at module load — Resend's constructor throws
// synchronously if no API key is available (env or arg), and this module is
// imported by Server Actions and Route Handlers, which Next.js imports
// during the build's "collect page data" step. Constructing eagerly
// meant any build without RESEND_API_KEY set would fail outright.
let resend: Resend | undefined;
function getResendClient(): Resend {
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

/**
 * Subject lines interpolate data (a book title an author typed, an order
 * id). Strip CR/LF and other control characters so nothing can smuggle a
 * header or a misleading second line into a mail client, and cap the length.
 */
function subjectPart(value: string, max = 120): string {
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  return cleaned.length > max ? `${cleaned.slice(0, max - 1)}…` : cleaned;
}

function send(to: string, subject: string, react: ReactElement) {
  return getResendClient().emails.send({ from: FROM, to, subject: subjectPart(subject, 200), react });
}

const ref = (orderId: string) => subjectPart(orderRef(orderId), 40);

// ── Store ───────────────────────────────────────────────────────────

/** S1: the customer confirmed their email. */
export async function sendWelcome(params: { to: string; name?: string | null }) {
  return send(params.to, `Welcome to ${BRAND}`, Welcome({ name: params.name }));
}

/** S2: a cash-on-delivery order is placed, or an online payment succeeded. */
export async function sendOrderPlaced(params: {
  to: string;
  orderId: string;
  summary: OrderSummary;
  hasParcel: boolean;
  hasEbook: boolean;
}) {
  const { to, ...props } = params;
  return send(to, `Order ${ref(params.orderId)} placed`, OrderPlaced(props));
}

/** S3: staff moved the parcel to its next step. */
export async function sendOrderProgress(params: {
  to: string;
  orderId: string;
  stage: OrderProgressStage;
  summary?: OrderSummary | null;
  carrier?: string | null;
  trackingNumber?: string | null;
  returnWindowDays?: number | null;
}) {
  const { to, ...props } = params;
  return send(to, ORDER_PROGRESS_SUBJECT[params.stage](ref(params.orderId)), OrderProgress(props));
}

/** S4: staff denied a new order. */
export async function sendOrderRefused(params: { to: string; orderId: string; refundCents: number; keepsEbook: boolean }) {
  const { to, ...props } = params;
  return send(to, `Order ${ref(params.orderId)} couldn't be accepted`, OrderRefused(props));
}

/** S5: staff recorded a refund as sent. */
export async function sendRefundSent(params: { to: string; orderId: string; refundCents: number; cashOnDelivery: boolean }) {
  const { to, ...props } = params;
  return send(to, `Refund sent for order ${ref(params.orderId)}`, RefundSent(props));
}

/** The customer cancelled some or all of an order from My Orders. */
export async function sendOrderCancelled(params: {
  to: string;
  orderId: string;
  items: string[];
  partial: boolean;
  refundCents: number;
}) {
  const { to, ...props } = params;
  const subject = `${params.partial ? "Items cancelled from" : "Cancelled:"} order ${ref(params.orderId)}`;
  return send(to, subject, OrderCancelled(props));
}

const RETURN_SUBJECT: Record<ReturnUpdateStage, string> = {
  requested: "Return requested for order",
  approved: "Return approved for order",
  rejected: "Return not accepted for order",
  completed: "Return complete for order",
};

/** A return was requested, approved, rejected or completed. */
export async function sendReturnUpdate(params: {
  to: string;
  stage: ReturnUpdateStage;
  orderId: string;
  items: string[];
  refundCents: number;
  cashOnDelivery: boolean;
  staffNote?: string | null;
}) {
  const { to, ...props } = params;
  return send(to, `${RETURN_SUBJECT[params.stage]} ${ref(params.orderId)}`, ReturnUpdate(props));
}

/** A self-publishing project changed status. Not sent yet: the wizard isn't built. */
export async function sendProjectStatusChanged(params: { to: string; bookTitle: string; status: string }) {
  return send(
    params.to,
    `Your project "${subjectPart(params.bookTitle)}" is now ${subjectPart(params.status, 40)}`,
    ProjectStatusChanged(params)
  );
}

// ── Admin ───────────────────────────────────────────────────────────

/** A1: the Owner invited someone to the admin. */
export async function sendStaffInvite(params: { to: string; name: string; inviteUrl: string; expiresInMinutes: number }) {
  const { to, ...props } = params;
  return send(to, `You're invited to the ${BRAND} admin`, StaffInvite(props));
}

/** A2: the Owner changed someone's role. */
export async function sendStaffRoleChanged(params: {
  to: string;
  name?: string | null;
  fromRole: string;
  toRole: string;
  signInUrl?: string | null;
}) {
  const { to, ...props } = params;
  return send(to, "Your admin role has changed", StaffRoleChanged(props));
}

/** A3: the Owner removed someone's staff account. */
export async function sendStaffRemoved(params: { to: string; name?: string | null }) {
  return send(params.to, "Your admin access has been removed", StaffRemoved({ name: params.name }));
}

export { getResendClient };
export type { OrderProgressStage, OrderSummary, ReturnUpdateStage };
