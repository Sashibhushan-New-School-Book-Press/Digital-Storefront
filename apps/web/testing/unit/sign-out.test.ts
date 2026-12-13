// @vitest-environment jsdom
// jsdom for localStorage/sessionStorage, which the cart and checkout stores persist to.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore } from "@/lib/cart-store";
import { useCheckoutStore } from "@/lib/checkout-store";

// signOutAndReload(): what the browser is left holding after sign-out. The
// Supabase client and the page load are stubbed.

const auth = vi.hoisted(() => ({ signOut: vi.fn(async (_options: unknown) => ({ error: null as Error | null })) }));
vi.mock("@repo/auth/client", () => ({ createClient: () => ({ auth }) }));

const { signOutAndReload } = await import("@/lib/sign-out");

let replace: ReturnType<typeof vi.fn>;

beforeEach(() => {
  auth.signOut.mockClear();
  replace = vi.fn();
  vi.stubGlobal("location", { replace });

  useCartStore.getState().replace(
    [{ productId: "book-1:paperback", title: "A Paperback", priceCents: 49_900, quantity: 1, fulfillmentType: "SHIP" }],
    "user-1"
  );
  useCheckoutStore.getState().setCheckout(
    {
      name: "A Reader",
      email: "reader@example.test",
      line1: "1 Road",
      line2: "",
      district: "Kolkata",
      city: "Kolkata",
      state: "West Bengal",
      pin: "700001",
      gst: "",
      billingSameAsShipping: true,
      billing: { name: "A Reader", line1: "1 Road", line2: "", district: "Kolkata", city: "Kolkata", state: "West Bengal", pin: "700001" },
    },
    null
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("signOutAndReload", () => {
  it("signs out, forgets the account's cart and checkout details, and loads the page afresh", async () => {
    expect(localStorage.getItem("cart-storage")).not.toBeNull();
    expect(sessionStorage.getItem("checkout-details")).not.toBeNull();

    await signOutAndReload("/");

    expect(auth.signOut).toHaveBeenCalledExactlyOnceWith({ scope: "global" });
    expect(useCartStore.getState()).toMatchObject({ items: [], ownerId: null });
    expect(useCheckoutStore.getState()).toMatchObject({ details: null, coupon: null });
    expect(localStorage.getItem("cart-storage")).toBeNull();
    expect(sessionStorage.getItem("checkout-details")).toBeNull();
    expect(replace).toHaveBeenCalledExactlyOnceWith("/");
  });

  it("still drops this browser's session when revoking it on the server fails", async () => {
    auth.signOut.mockResolvedValueOnce({ error: new Error("Failed to fetch") });

    await signOutAndReload("/sign-in?notice=password-updated");

    expect(auth.signOut.mock.calls).toEqual([[{ scope: "global" }], [{ scope: "local" }]]);
    expect(replace).toHaveBeenCalledExactlyOnceWith("/sign-in?notice=password-updated");
  });
});
