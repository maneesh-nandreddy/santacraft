import { describe, expect, it } from "vitest";
import { buildUpiLink } from "@/lib/upi";
import { buildWhatsAppLink, fillTemplate } from "@/lib/whatsapp";
import { normalizeIndianPhone } from "@/lib/phone";
import { buildGiftNote } from "@/lib/notes";

describe("UPI link", () => {
  it("builds a deep link with rupees amount and encoded fields", () => {
    const l = buildUpiLink({ upiId: "ravi@okbank", payeeName: "Santa Craft", amountPaise: 17500, orderNo: "SS-0012" });
    expect(l).toBe("upi://pay?pa=ravi%40okbank&pn=Santa%20Craft&am=175.00&cu=INR&tn=SS-0012");
  });
});

describe("WhatsApp", () => {
  it("prefixes 91 and URL-encodes the text", () => {
    expect(buildWhatsAppLink("98765 43210", "Hi there\n50% done & dusted")).toBe(
      "https://wa.me/919876543210?text=Hi%20there%0A50%25%20done%20%26%20dusted",
    );
  });
  it("fills placeholders and leaves unknown ones visible", () => {
    expect(fillTemplate("Hi {buyer}, {order_no} {oops}", { buyer: "Anu", order_no: "SS-1" })).toBe("Hi Anu, SS-1 {oops}");
  });
});

describe("phone", () => {
  it("normalises Indian numbers", () => {
    expect(normalizeIndianPhone("+91 98765-43210")).toBe("9876543210");
    expect(normalizeIndianPhone("09876543210")).toBe("9876543210");
    expect(normalizeIndianPhone("1234567890")).toBeNull();
    expect(normalizeIndianPhone("98765")).toBeNull();
  });
});

describe("gift note", () => {
  it("builds from likes and the funny detail", () => {
    const n = buildGiftNote("Dear {colleague}, {likes_phrase}. {funny_line}", {
      colleague: "Priya", likes: ["Coffee", "Books", "Other"], likesOther: "Trekking", funnyDetail: "she names every printer.",
    });
    expect(n).toBe("Dear Priya, with your love for coffee, books and trekking. We all remember: she names every printer.");
  });
  it("falls back gracefully with no details", () => {
    expect(buildGiftNote("{colleague}: {funny_line}", { colleague: "Sam", likes: [] })).toContain("You make work way more fun");
  });
});
