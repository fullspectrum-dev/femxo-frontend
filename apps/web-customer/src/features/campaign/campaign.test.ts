import { describe, expect, it } from "vitest";
import { inAudience } from "./components/Audience";
import { couponTerms } from "./components/CouponStrip";
import { formatRemaining } from "./components/FlashDeal";

describe("flash deal clock", () => {
  it("counts hours, minutes and seconds, with days when there are any, and stops at zero", () => {
    expect(formatRemaining(((2 * 60 + 14) * 60 + 5) * 1000)).toBe("02:14:05");
    expect(formatRemaining((2 * 86_400 + 4 * 3600 + 10 * 60 + 5) * 1000 + 999)).toBe("2d 04:10:05");
    expect(formatRemaining(-5000)).toBe("00:00:00");
  });
});

describe("coupon terms", () => {
  const base = { kind: "percent", percentBp: 1000, fixedPaise: null, maxDiscountPaise: 10_000, minOrderPaise: 50_000 };
  it("say only what the coupon carries", () => {
    expect(couponTerms(base)).toBe("10% off up to ₹100 on orders above ₹500");
    expect(couponTerms({ ...base, maxDiscountPaise: null, minOrderPaise: 0 })).toBe("10% off");
    expect(couponTerms({ ...base, kind: "fixed", percentBp: null, fixedPaise: 5_000 })).toBe("₹50 off on orders above ₹500");
    expect(couponTerms({ ...base, percentBp: 1250 })).toBe("12.5% off up to ₹100 on orders above ₹500");
  });
});

describe("placement audience", () => {
  it("shows everyone's placements always, and Prime or new-customer ones only once that is known to be true", () => {
    const unknown = { prime: null, isNew: null };
    expect(inAudience("all", unknown)).toBe(true);
    expect(inAudience("prime", unknown)).toBe(false);
    expect(inAudience("new", unknown)).toBe(false);
    expect(inAudience("prime", { prime: true, isNew: false })).toBe(true);
    expect(inAudience("new", { prime: true, isNew: false })).toBe(false);
    expect(inAudience("new", { prime: false, isNew: true })).toBe(true);
  });
});
