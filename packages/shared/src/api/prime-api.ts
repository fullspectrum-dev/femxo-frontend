import { z } from "zod";
import { PrimeMembership, PrimePlan, PrimePurchase, QrCard } from "../contracts/commerce";
import type { ApiAdapter } from "./adapter";
import { STORE_BASE } from "./auth-api";
import { request } from "./request";

const Plans = z.object({ items: z.array(PrimePlan) });
const CardEnvelope = z.object({ card: QrCard });

/** PrimeApi: plans, the customer's membership, and buying (the payment itself is Razorpay Checkout, like an order's). */
export function createPrimeApi(adapter: ApiAdapter) {
  return {
    /** Public. */
    plans: async (signal?: AbortSignal) => (await request(adapter, { method: "GET", path: `${STORE_BASE}/membership/plans`, signal }, Plans)).items,
    membership: (signal?: AbortSignal) => request(adapter, { method: "GET", path: `${STORE_BASE}/membership/current`, signal }, PrimeMembership),
    /**
     * Creates the payment for a plan (the price is the plan's, on the server). The same `idempotencyKey` returns the same
     * payment, so keep one per attempt and reuse it on retry. Prime starts when the payment is captured, not when this returns.
     */
    purchase: (planId: string, idempotencyKey: string) =>
      request(adapter, { method: "POST", path: `${STORE_BASE}/membership/purchase`, body: { planId, idempotencyKey } }, PrimePurchase),
    /** The member's QR card. 404 NOT_PRIME while there is no live membership. */
    qrCard: async (signal?: AbortSignal) => (await request(adapter, { method: "GET", path: `${STORE_BASE}/me/qr-card`, signal }, CardEnvelope)).card,
    /** A new code for the same card (a screenshot was shared): the old code stops working at once. */
    rotateQrCard: async () => (await request(adapter, { method: "POST", path: `${STORE_BASE}/me/qr-card/rotate`, body: {} }, CardEnvelope)).card,
  };
}

export type PrimeApi = ReturnType<typeof createPrimeApi>;
