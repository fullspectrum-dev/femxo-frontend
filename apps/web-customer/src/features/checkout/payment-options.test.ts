import { describe, expect, it } from "vitest";
import { paymentOptions } from "./payment-options";

const config = { codMaxPaise: 500000, codOpenOrderLimit: 2, codEnabled: true, onlineEnabled: true, deliveryChargePaise: 0, maxOrderPaise: 50000000 };

describe("paymentOptions", () => {
  it("offers both, starting on online, for an ordinary order", () => {
    const o = paymentOptions(config, 100000);
    expect(o).toMatchObject({ cod: { enabled: true }, online: { enabled: true }, preferred: "online", tooLarge: null });
    expect(o.cod.note).toMatch(/₹5,000 per order.*2 open cash orders/);
  });

  it("turns COD off above the cap and says why, before the customer submits", () => {
    const o = paymentOptions(config, 500001);
    expect(o.cod).toMatchObject({ enabled: false });
    expect(o.cod.note).toMatch(/up to ₹5,000 per order/);
    expect(o.preferred).toBe("online");
  });

  it("turns COD off when the cap is 0 or COD is disabled", () => {
    expect(paymentOptions({ ...config, codMaxPaise: 0 }, 100).cod.enabled).toBe(false);
    expect(paymentOptions({ ...config, codEnabled: false }, 100).cod.note).toMatch(/isn't available/);
  });

  it("falls back to COD when online payment is off, and to nothing when both are", () => {
    expect(paymentOptions({ ...config, onlineEnabled: false }, 100)).toMatchObject({ online: { enabled: false }, preferred: "cod" });
    expect(paymentOptions({ ...config, onlineEnabled: false, codEnabled: false }, 100).preferred).toBeNull();
  });

  it("warns when an order is over the largest the server takes", () => {
    expect(paymentOptions({ ...config, maxOrderPaise: 1000 }, 2000).tooLarge).toMatch(/at most ₹10/);
  });

  it("disables nothing when the config couldn't be read (the server still decides)", () => {
    expect(paymentOptions(null, 99999999)).toMatchObject({ cod: { enabled: true }, online: { enabled: true }, preferred: "online", tooLarge: null });
  });
});
