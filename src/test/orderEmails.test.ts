import { describe, expect, it } from "vitest";
import { orderMessage, validEmail, type OrderMessageData } from "../../supabase/functions/order-email-worker/messages";

const order: OrderMessageData = {
  order_number: 123, subtotal: 246.5,
  customer: { name: "Private Name", email: "buyer@example.invalid", phone: "+99365123456", address: "Private Address", note: "Private Note" },
  items: [{ name_ru: "Private Product", quantity: 2, unit_price: 123.25 }],
};
describe("order notification templates", () => {
  it("sends only the minimum receipt data to the unverified customer email", () => {
    const m = orderMessage(order, "customer", "admin@example.invalid");
    expect(m.to).toBe("buyer@example.invalid");
    expect(m.subject).toContain("123");
    expect(m.text).toContain("246.50 TMT");
    for (const field of ["Private Name","Private Address","Private Note","Private Product","+99365123456"])
      expect(m.text).not.toContain(field);
  });
  it("uses a server-configured admin recipient and order snapshot", () => {
    const m = orderMessage(order, "admin", "admin@example.invalid");
    expect(m.to).toBe("admin@example.invalid");
    expect(m.text).toContain("Private Product");
    expect(m.text).toContain("2 × 123.25 TMT");
    expect(m.text).toContain("Private Address");
  });
  it("rejects multiple recipients and malformed addresses", () => {
    expect(validEmail("buyer@example.invalid")).toBe(true);
    for (const value of ["bad", "x@y.z,a@b.c", "a@b.c\nBcc:x@y.z", ""]) expect(validEmail(value)).toBe(false);
  });
});
