import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  CreatePaymentOrderInput,
  CreatePaymentOrderResult,
  PaymentProviderAdapter,
} from "./provider";

export class RazorpayAdapter implements PaymentProviderAdapter {
  readonly providerName = "RAZORPAY";

  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
    private readonly webhookSecret: string
  ) {}

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    const auth = Buffer.from(`${this.keyId}:${this.keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountMinor,
        currency: input.currency,
        receipt: input.receipt,
        notes: input.notes ?? {},
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Razorpay order creation failed (${res.status}): ${errText}`);
    }

    const data = (await res.json()) as { id: string; amount: number; currency: string };
    return {
      providerOrderId: data.id,
      amountMinor: data.amount,
      currency: data.currency,
    };
  }

  verifyCheckoutSignature(params: {
    orderId: string;
    paymentId: string;
    signature: string;
  }): boolean {
    const expected = createHmac("sha256", this.keySecret)
      .update(`${params.orderId}|${params.paymentId}`)
      .digest("hex");
    return safeCompareHex(expected, params.signature);
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const expected = createHmac("sha256", this.webhookSecret)
      .update(rawBody)
      .digest("hex");
    return safeCompareHex(expected, signature);
  }
}

function safeCompareHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
