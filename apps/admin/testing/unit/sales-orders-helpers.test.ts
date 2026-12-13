import { describe, expect, it, vi } from "vitest";
import { customerEmailOf, shippingEmail } from "@/app/supply/sales-orders/customer";
import { FILTERS, isSalesOrderFilter } from "@/app/supply/sales-orders/filters";

// The Sales Orders page's small pure pieces: which address order emails go
// to, and the `?filter=` the dashboard's "needs attention" links open the
// list with. (customer.ts also schedules emails with `after()`, stubbed.)

vi.mock("next/server", () => ({ after: vi.fn() }));

describe("customerEmailOf", () => {
  it("prefers the account's address, then a guest's, then the one typed at checkout", () => {
    const snapshot = { email: "typed@example.test" };
    expect(customerEmailOf({ user: { email: "account@example.test" }, guestEmail: "guest@example.test", shippingAddress: snapshot })).toBe(
      "account@example.test"
    );
    expect(customerEmailOf({ user: null, guestEmail: "guest@example.test", shippingAddress: snapshot })).toBe("guest@example.test");
    expect(customerEmailOf({ user: null, guestEmail: null, shippingAddress: snapshot })).toBe("typed@example.test");
    expect(customerEmailOf({ user: null, guestEmail: null, shippingAddress: null })).toBeNull();
  });
});

describe("shippingEmail", () => {
  it("reads the email typed at checkout from the address snapshot", () => {
    expect(shippingEmail({ name: "A Reader", email: "reader@example.test" })).toBe("reader@example.test");
  });

  it.each([null, "reader@example.test", 42, ["reader@example.test"], { email: 42 }, { name: "No email" }])(
    "finds none in %j",
    (snapshot) => expect(shippingEmail(snapshot)).toBeNull()
  );
});

describe("isSalesOrderFilter", () => {
  it("accepts every choice the list offers", () => {
    for (const { value } of FILTERS) expect(isSalesOrderFilter(value)).toBe(true);
  });

  it.each(["", "Returns", "refund", "all ", "__proto__", "toString"])("refuses %j", (value) => {
    expect(isSalesOrderFilter(value)).toBe(false);
  });
});
