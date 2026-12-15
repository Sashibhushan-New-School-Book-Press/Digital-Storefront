import { describe, expect, it } from "vitest";
import {
  emailLinks,
  gmailComposeUrl,
  isMobileDevice,
  isMobileRequest,
  mailtoUrl,
  profileUrls,
  socialLinkEntries,
  whatsAppAppUrl,
  whatsAppLinks,
  whatsAppUrl,
} from "@/lib/contact";

describe("whatsAppUrl", () => {
  it("strips +, spaces and dashes down to the digits wa.me wants", () => {
    expect(whatsAppUrl("+91 98765-43210")).toBe("https://wa.me/919876543210");
  });

  it("drops a leading international 00 prefix", () => {
    expect(whatsAppUrl("0091 9876543210")).toBe("https://wa.me/919876543210");
  });

  it("encodes the pre-filled message", () => {
    expect(whatsAppUrl("919876543210", "Hi & hello?")).toBe("https://wa.me/919876543210?text=Hi%20%26%20hello%3F");
  });

  it("is null when unset, too short or too long", () => {
    expect(whatsAppUrl(undefined)).toBeNull();
    expect(whatsAppUrl("")).toBeNull();
    expect(whatsAppUrl("98765")).toBeNull();
    expect(whatsAppUrl("1234567890123456")).toBeNull();
  });
});

describe("whatsAppAppUrl", () => {
  it("builds the whatsapp:// link WhatsApp Desktop answers, with the same digits", () => {
    expect(whatsAppAppUrl("+91 98765-43210")).toBe("whatsapp://send?phone=919876543210");
  });

  it("adds the pre-filled message as a second parameter", () => {
    expect(whatsAppAppUrl("919876543210", "Hi & hello?")).toBe("whatsapp://send?phone=919876543210&text=Hi%20%26%20hello%3F");
  });

  it("is null for an unusable number", () => {
    expect(whatsAppAppUrl(null)).toBeNull();
    expect(whatsAppAppUrl("98765")).toBeNull();
  });
});

describe("mailtoUrl", () => {
  it("builds a mailto link with an encoded subject", () => {
    expect(mailtoUrl(" hello@example.in ", "Order query")).toBe("mailto:hello@example.in?subject=Order%20query");
  });

  it("is null for a blank or malformed address", () => {
    expect(mailtoUrl(null)).toBeNull();
    expect(mailtoUrl("   ")).toBeNull();
    expect(mailtoUrl("not-an-email")).toBeNull();
  });
});

describe("gmailComposeUrl", () => {
  it("opens Gmail's full-page compose screen with To and the subject filled in", () => {
    expect(gmailComposeUrl(" hello@example.in ", "Order query")).toBe(
      "https://mail.google.com/mail/?view=cm&fs=1&to=hello%40example.in&su=Order%20query",
    );
  });

  it("leaves the subject out when there isn't one", () => {
    expect(gmailComposeUrl("hello@example.in")).toBe("https://mail.google.com/mail/?view=cm&fs=1&to=hello%40example.in");
  });

  it("can't smuggle extra parameters in through the address", () => {
    expect(gmailComposeUrl("a&bcc=x@example.in")).toBe("https://mail.google.com/mail/?view=cm&fs=1&to=a%26bcc%3Dx%40example.in");
  });

  it("is null for a blank or malformed address", () => {
    expect(gmailComposeUrl(undefined)).toBeNull();
    expect(gmailComposeUrl("not-an-email")).toBeNull();
  });
});

describe("whatsAppLinks / emailLinks", () => {
  it("pairs the phone/tablet link with the desktop one", () => {
    expect(whatsAppLinks("+91 98765 43210")).toEqual({
      mobile: "https://wa.me/919876543210",
      desktop: "whatsapp://send?phone=919876543210",
    });
    expect(emailLinks("hello@example.in")).toEqual({
      mobile: "mailto:hello@example.in",
      desktop: "https://mail.google.com/mail/?view=cm&fs=1&to=hello%40example.in",
    });
  });

  it("is null when the number or address is unusable, which hides the button", () => {
    expect(whatsAppLinks(undefined)).toBeNull();
    expect(emailLinks("")).toBeNull();
  });
});

const UA = {
  androidPhone:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  androidTablet:
    "Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  iPhone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  firefoxAndroid: "Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0",
  windowsChrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  // A Mac, and also what Safari on an iPad sends by default.
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  linuxFirefox: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
};

describe("isMobileRequest", () => {
  it("treats phones and tablets as mobile", () => {
    for (const ua of [UA.androidPhone, UA.androidTablet, UA.iPhone, UA.firefoxAndroid]) {
      expect(isMobileRequest(ua)).toBe(true);
    }
  });

  it("treats desktop browsers as desktop", () => {
    for (const ua of [UA.windowsChrome, UA.mac, UA.linuxFirefox]) {
      expect(isMobileRequest(ua)).toBe(false);
    }
  });

  it("trusts Chromium's Sec-CH-UA-Mobile hint", () => {
    expect(isMobileRequest(UA.windowsChrome, "?1")).toBe(true);
    expect(isMobileRequest(UA.windowsChrome, "?0")).toBe(false);
  });

  it("defaults to desktop with no User-Agent", () => {
    expect(isMobileRequest(null)).toBe(false);
  });
});

describe("isMobileDevice", () => {
  it("spots an iPad behind its Mac User-Agent by its touchscreen", () => {
    expect(isMobileDevice(UA.mac, 5)).toBe(true);
    expect(isMobileDevice(UA.mac, 0)).toBe(false);
  });

  it("keeps a touchscreen Windows laptop on desktop links", () => {
    expect(isMobileDevice(UA.windowsChrome, 10)).toBe(false);
  });

  it("agrees with the server on phones", () => {
    expect(isMobileDevice(UA.iPhone, 5)).toBe(true);
    expect(isMobileDevice(UA.androidPhone, 5)).toBe(true);
  });
});

describe("socialLinkEntries", () => {
  it("keeps only https links from the Site Settings object", () => {
    expect(
      socialLinkEntries({ instagram: "https://instagram.com/press", twitter: "javascript:alert(1)", facebook: 42 })
    ).toEqual([["instagram", "https://instagram.com/press"]]);
  });

  it("is empty for anything that isn't an object of links", () => {
    expect(socialLinkEntries(null)).toEqual([]);
    expect(socialLinkEntries("https://instagram.com/press")).toEqual([]);
    expect(socialLinkEntries(["https://instagram.com/press"])).toEqual([]);
  });
});

describe("profileUrls", () => {
  it("keeps profile pages and drops a site's bare homepage", () => {
    expect(
      profileUrls({ instagram: "https://instagram.com/press", twitter: "https://twitter.com", facebook: "https://facebook.com/" })
    ).toEqual(["https://instagram.com/press"]);
  });
});
