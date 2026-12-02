import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { RazorpayAdapter } from "./razorpay";

describe("RazorpayAdapter Signature Verification", () => {
  const adapter = new RazorpayAdapter("rzp_test_id", "test_key_secret", "test_webhook_secret");

  it("verifies valid checkout signature", () => {
    const orderId = "order_123";
    const paymentId = "pay_456";
    const sig = createHmac("sha256", "test_key_secret")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(adapter.verifyCheckoutSignature({ orderId, paymentId, signature: sig })).toBe(true);
    expect(adapter.verifyCheckoutSignature({ orderId, paymentId, signature: "bad_sig" })).toBe(false);
  });

  it("verifies valid webhook signature", () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const sig = createHmac("sha256", "test_webhook_secret").update(body).digest("hex");

    expect(adapter.verifyWebhookSignature(body, sig)).toBe(true);
    expect(adapter.verifyWebhookSignature(body, "tampered")).toBe(false);
  });
});
