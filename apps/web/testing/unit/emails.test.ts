import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@react-email/components";

// Every email @repo/email sends, rendered for real with Resend stubbed out:
// the subject, the sender, the wording the Press approved, and that every
// "click here" lands on the right storefront page.

const sent = vi.hoisted(() => [] as { from: string; to: string; subject: string; react: React.ReactElement }[]);
vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: async (message: (typeof sent)[number]) => {
        sent.push(message);
        return { data: { id: "email_1" }, error: null };
      },
    };
  },
}));

vi.stubEnv("NEXT_PUBLIC_STOREFRONT_URL", "https://shop.example.test/some/page");
vi.stubEnv("EMAIL_FROM", "");
const email = await import("@repo/email");

const ORDER_ID = "cmorder0000000000000a1b2c";
const ORDER_LINK = `https://shop.example.test/account/orders?order=${ORDER_ID}`;

const summary = {
  lines: [{ label: "Maths Primer (Paperback)", quantity: 2, amountCents: 99_800, cancelled: false }],
  subtotalCents: 99_800,
  discountCents: 0,
  discountCode: null,
  shippingCents: 4_000,
  taxCents: 0,
  totalCents: 103_800,
  paymentLabel: "Cash on delivery",
  deliveryAddress: ["A Reader", "12 Park Street", "Kolkata", "West Bengal – 700016"],
};

async function last() {
  const message = sent.at(-1)!;
  return {
    ...message,
    html: await render(message.react),
    text: (await render(message.react, { plainText: true })).replace(/\s+/g, " "),
  };
}

beforeEach(() => {
  sent.length = 0;
});

describe("store emails", () => {
  it("sends from the Press's no-reply address, and links only to the storefront's origin", async () => {
    await email.sendWelcome({ to: "reader@example.test", name: "Asha" });
    const { from, subject, text, html } = await last();
    expect(from).toBe("Sashibhusan New School Book Press <no-reply@sashibhusan.com>");
    expect(subject).toBe("Welcome to Sashibhusan New School Book Press");
    expect(text).toContain("Welcome to Sashibhusan New School Book Press. Your account has been successfully created.");
    expect(html).toContain('href="https://shop.example.test/"');
    expect(html).toContain('src="https://shop.example.test/email-logo.jpg"');
    expect(html).toContain('href="https://shop.example.test/contact"');
  });

  it("confirms a placed order with its summary and a way to cancel it", async () => {
    await email.sendOrderPlaced({ to: "reader@example.test", orderId: ORDER_ID, summary, hasParcel: true, hasEbook: false });
    const { subject, text, html } = await last();
    expect(subject).toBe("Order #a1b2c placed");
    expect(text).toContain("Your order #a1b2c has been successfully placed.");
    expect(text).toContain("you can cancel it before it is dispatched");
    expect(text).toContain("Maths Primer (Paperback) × 2");
    expect(text).toContain("₹1,038");
    expect(text).toContain("12 Park Street");
    expect(html).toContain(`href="${ORDER_LINK}"`);
    expect(text).not.toContain("My Library");
  });

  it("tells an e-book order it's ready, and when it can still be cancelled", async () => {
    await email.sendOrderPlaced({
      to: "reader@example.test",
      orderId: ORDER_ID,
      summary: { ...summary, deliveryAddress: null, paymentLabel: "Paid online" },
      hasParcel: false,
      hasEbook: true,
    });
    const { text, html } = await last();
    expect(text).toContain("as long as you haven't downloaded it");
    expect(text).toContain("Your e-book is ready to download in My Library.");
    expect(text).not.toContain("dispatched");
    expect(html).toContain('href="https://shop.example.test/account/library"');
  });

  it("emails each step of the parcel in the agreed words", async () => {
    const steps = [
      ["accepted", "Order #a1b2c confirmed", "Your order #a1b2c has been successfully accepted."],
      ["preparing", "Order #a1b2c is being packed", "It can no longer be cancelled."],
      ["shipped", "Order #a1b2c has been shipped", "Tracking number: DL-123"],
      ["out_for_delivery", "Order #a1b2c is out for delivery", "is out for delivery and will reach you soon."],
      ["delivered", "Order #a1b2c delivered", "Please share a review of your order. Your support means a lot to us."],
    ] as const;
    for (const [stage, subject, words] of steps) {
      await email.sendOrderProgress({
        to: "reader@example.test",
        orderId: ORDER_ID,
        stage,
        summary: stage === "accepted" ? summary : null,
        carrier: "Delhivery",
        trackingNumber: "DL-123",
        returnWindowDays: 7,
      });
      const message = await last();
      expect(message.subject).toBe(subject);
      expect(message.text).toContain(words);
      expect(message.html).toContain(`href="${ORDER_LINK}"`);
    }
    expect((await last()).text).toContain("You can return eligible items within 7 days from My Orders.");
  });

  it("says what a refused order is owed, and keeps its e-book", async () => {
    await email.sendOrderRefused({ to: "reader@example.test", orderId: ORDER_ID, refundCents: 53_900, keepsEbook: true });
    const { subject, text } = await last();
    expect(subject).toBe("Order #a1b2c couldn't be accepted");
    expect(text).toContain("its printed items have been cancelled");
    expect(text).toContain("Your e-book stays in My Library.");
    expect(text).toContain("A refund of ₹539 will be sent to your original payment method.");

    await email.sendOrderRefused({ to: "reader@example.test", orderId: ORDER_ID, refundCents: 0, keepsEbook: false });
    expect((await last()).text).not.toContain("refund");
  });

  it("tells the customer a refund is on its way, by the route it took", async () => {
    await email.sendRefundSent({ to: "reader@example.test", orderId: ORDER_ID, refundCents: 19_950, cashOnDelivery: false });
    let message = await last();
    expect(message.subject).toBe("Refund sent for order #a1b2c");
    expect(message.text).toContain("We've sent a refund of ₹199.50 for your order #a1b2c.");
    expect(message.text).toContain("5–7 working days");

    await email.sendRefundSent({ to: "reader@example.test", orderId: ORDER_ID, refundCents: 19_950, cashOnDelivery: true });
    message = await last();
    expect(message.text).toContain("It has been sent by bank transfer or UPI.");
  });
});

describe("admin emails", () => {
  it("invites with a link that expires in an hour", async () => {
    await email.sendStaffInvite({ to: "new@example.test", name: "Ravi", inviteUrl: "https://admin.example.test/join/tok", expiresInMinutes: 60 });
    const { subject, text, html } = await last();
    expect(subject).toBe("You're invited to the Sashibhusan New School Book Press admin");
    expect(text).toContain("You have been invited to join the Sashibhusan New School Book Press admin.");
    expect(text).toContain("expires in 1 hour");
    expect(html).toContain('href="https://admin.example.test/join/tok"');
    // Staff emails don't send people to the storefront's contact page.
    expect(html).not.toContain("/contact");
  });

  it("names the old and new role", async () => {
    await email.sendStaffRoleChanged({ to: "ravi@example.test", name: "Ravi", fromRole: "Read-only", toRole: "Support", signInUrl: null });
    const { subject, text } = await last();
    expect(subject).toBe("Your admin role has changed");
    expect(text).toContain("Your role has been changed from Read-only to Support.");
  });

  it("says plainly that access is gone", async () => {
    await email.sendStaffRemoved({ to: "ravi@example.test", name: "Ravi" });
    const { subject, text } = await last();
    expect(subject).toBe("Your admin access has been removed");
    expect(text).toContain("as your staff account and sign-in have been deleted. Thank you.");
  });
});
