import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { verifyStripeSignature } from "@/lib/stripe";

const secret = "whsec_test";
const sign = (body: string, t: number) => `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;

describe("stripe webhook signature", () => {
  const body = JSON.stringify({ type: "checkout.session.completed" });
  const now = 1_800_000_000_000;
  const t = now / 1000;
  it("accepts a genuine signature", async () => {
    expect(await verifyStripeSignature(secret, body, sign(body, t), now)).toBe(true);
  });
  it("rejects a changed body, a wrong secret, an old timestamp or no header", async () => {
    expect(await verifyStripeSignature(secret, body + " ", sign(body, t), now)).toBe(false);
    expect(await verifyStripeSignature("whsec_other", body, sign(body, t), now)).toBe(false);
    expect(await verifyStripeSignature(secret, body, sign(body, t - 600), now)).toBe(false);
    expect(await verifyStripeSignature(secret, body, null, now)).toBe(false);
  });
});
