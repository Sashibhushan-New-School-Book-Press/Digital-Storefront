import type { ReactNode } from "react";
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import { BRAND, logoUrl, rupees, storeLink } from "../brand";

/**
 * The frame every email shares: the logo, a white card with the heading and
 * body, and a footer. The logo keeps its own colours in every email; the
 * rest follows who the email is for.
 */

type Palette = Record<"brand" | "ink" | "muted" | "page" | "line" | "tile", string>;

/** Customer emails: the storefront's colours (`tailwind-preset.css`): brand blue, ink navy, the pale page. */
export const color: Palette = {
  brand: "#007ACC",
  ink: "#1D1C5E",
  muted: "#55577A",
  page: "#F4F7FB",
  line: "#DDE3EC",
  tile: "#EEF2F8",
};

/**
 * Staff emails (the admin's invite, role change and removal): black and
 * white only, like the back office itself (apps/admin/app/globals.css). The
 * page is white so the logo's white background sits flush.
 */
export const staffColor: Palette = {
  brand: "#000000",
  ink: "#000000",
  muted: "#6B6B6B",
  page: "#FFFFFF",
  line: "#BDBDBD",
  tile: "#F2F2F2",
};

/** Who an email is for, which picks its colours. Staff emails come from the admin. */
export type Audience = "customer" | "staff";

function paletteFor(audience: Audience): Palette {
  return audience === "staff" ? staffColor : color;
}

const font = "'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function EmailLayout({
  preview,
  heading,
  audience = "customer",
  children,
}: {
  /** The line mail clients show next to the subject. */
  preview: string;
  heading: string;
  /** Staff emails come from the admin: black and white, and no link to the storefront's contact page. */
  audience?: Audience;
  children: ReactNode;
}) {
  const logo = logoUrl();
  const c = paletteFor(audience);
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ margin: 0, padding: "24px 12px", backgroundColor: c.page, fontFamily: font, color: c.ink }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Section style={{ padding: "8px 8px 20px" }}>
            {logo ? (
              <Img src={logo} alt={BRAND} width="300" height="27" style={{ display: "block", border: 0 }} />
            ) : (
              <Text style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: c.ink }}>{BRAND}</Text>
            )}
          </Section>

          <Section style={{ backgroundColor: "#FFFFFF", borderRadius: "16px", padding: "32px 28px", border: `1px solid ${c.line}` }}>
            <Heading as="h1" style={{ margin: "0 0 16px", fontSize: "24px", lineHeight: "1.25", fontWeight: 700, color: c.ink }}>
              {heading}
            </Heading>
            {children}
          </Section>

          <Section style={{ padding: "20px 8px 0" }}>
            <Text style={{ margin: 0, fontSize: "12px", lineHeight: "1.6", color: c.muted }}>
              {audience === "staff"
                ? `This is an automated email from the ${BRAND} admin. Please don't reply to it.`
                : `This is an automated email from ${BRAND}. Please don't reply to it.`}
            </Text>
            {audience === "customer" && (
              <Text style={{ margin: "4px 0 0", fontSize: "12px", lineHeight: "1.6", color: c.muted }}>
                Need help?{" "}
                <Link href={storeLink("/contact")} style={{ color: c.brand }}>
                  Contact us
                </Link>
              </Text>
            )}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** A paragraph of body copy. `muted` for side notes. Pass the layout's `audience`. */
export function P({
  children,
  muted = false,
  audience = "customer",
}: {
  children: ReactNode;
  muted?: boolean;
  audience?: Audience;
}) {
  const c = paletteFor(audience);
  return (
    <Text style={{ margin: "0 0 14px", fontSize: muted ? "14px" : "16px", lineHeight: "1.6", color: muted ? c.muted : c.ink }}>
      {children}
    </Text>
  );
}

/** The main button. `secondary` for a second, lesser action. Pass the layout's `audience`. */
export function CTA({
  href,
  children,
  secondary = false,
  audience = "customer",
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
  audience?: Audience;
}) {
  const c = paletteFor(audience);
  return (
    <Section style={{ margin: "4px 0 18px" }}>
      <Button
        href={href}
        style={{
          display: "inline-block",
          padding: "12px 22px",
          borderRadius: "8px",
          fontSize: "15px",
          fontWeight: 700,
          textDecoration: "none",
          backgroundColor: secondary ? "#FFFFFF" : c.brand,
          color: secondary ? c.brand : "#FFFFFF",
          border: `2px solid ${c.brand}`,
        }}
      >
        {children}
      </Button>
    </Section>
  );
}

/** A grey box: a message from staff, the courier details. */
export function Note({ children }: { children: ReactNode }) {
  return (
    <Section style={{ backgroundColor: color.tile, borderRadius: "8px", padding: "12px 16px", margin: "0 0 16px" }}>
      {children}
    </Section>
  );
}

/** A plain list of items: "Title (Paperback) × 2". */
export function ItemList({ items }: { items: string[] }) {
  return (
    <Section style={{ margin: "0 0 14px" }}>
      {items.map((item, index) => (
        <Text key={index} style={{ margin: "0 0 4px", fontSize: "15px", lineHeight: "1.5", color: color.ink }}>
          • {item}
        </Text>
      ))}
    </Section>
  );
}

/**
 * What an order email shows of the order. Built by `toOrderSummary()` in
 * `@repo/database` (order-summary.ts), which both apps call.
 */
export interface OrderSummary {
  lines: { label: string; quantity: number; amountCents: number; cancelled: boolean }[];
  subtotalCents: number;
  discountCents: number;
  discountCode: string | null;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  /** "Cash on delivery" or "Paid online". */
  paymentLabel: string | null;
  deliveryAddress: string[] | null;
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  const style = { margin: "0", padding: "4px 0", fontSize: strong ? "16px" : "15px", fontWeight: strong ? 700 : 400, color: color.ink };
  return (
    <Row>
      <Column>
        <Text style={style}>{label}</Text>
      </Column>
      <Column align="right">
        <Text style={style}>{value}</Text>
      </Column>
    </Row>
  );
}

/** The order's lines, totals and delivery address. */
export function OrderSummaryBlock({ orderRef, summary }: { orderRef: string; summary: OrderSummary }) {
  return (
    <Section style={{ marginTop: "8px" }}>
      <Hr style={{ borderColor: color.line, margin: "8px 0 16px" }} />
      <Heading as="h2" style={{ margin: "0 0 10px", fontSize: "17px", fontWeight: 700, color: color.ink }}>
        Your order {orderRef}
      </Heading>
      {summary.lines.map((line, index) => (
        <Row key={index}>
          <Column>
            <Text
              style={{
                margin: 0,
                padding: "5px 0",
                fontSize: "15px",
                lineHeight: "1.45",
                color: line.cancelled ? color.muted : color.ink,
                textDecoration: line.cancelled ? "line-through" : "none",
              }}
            >
              {line.label}
              {line.quantity > 1 ? ` × ${line.quantity}` : ""}
              {line.cancelled ? " (cancelled)" : ""}
            </Text>
          </Column>
          <Column align="right" style={{ width: "110px", verticalAlign: "top" }}>
            <Text style={{ margin: 0, padding: "5px 0", fontSize: "15px", color: line.cancelled ? color.muted : color.ink }}>
              {rupees(line.amountCents)}
            </Text>
          </Column>
        </Row>
      ))}
      <Hr style={{ borderColor: color.line, margin: "10px 0" }} />
      <SummaryRow label="Subtotal" value={rupees(summary.subtotalCents)} />
      {summary.discountCents > 0 && (
        <SummaryRow
          label={summary.discountCode ? `Discount (${summary.discountCode})` : "Discount"}
          value={`− ${rupees(summary.discountCents)}`}
        />
      )}
      <SummaryRow label="Delivery" value={summary.shippingCents > 0 ? rupees(summary.shippingCents) : "Free"} />
      {summary.taxCents > 0 && <SummaryRow label="GST" value={rupees(summary.taxCents)} />}
      <SummaryRow label="Total" value={rupees(summary.totalCents)} strong />
      {summary.paymentLabel && <P muted>Payment: {summary.paymentLabel}</P>}
      {summary.deliveryAddress && summary.deliveryAddress.length > 0 && (
        <>
          <Text style={{ margin: "12px 0 4px", fontSize: "13px", fontWeight: 700, color: color.muted }}>DELIVERY ADDRESS</Text>
          {summary.deliveryAddress.map((line, index) => (
            <Text key={index} style={{ margin: 0, fontSize: "15px", lineHeight: "1.5", color: color.ink }}>
              {line}
            </Text>
          ))}
        </>
      )}
    </Section>
  );
}
