"use client";

import { Copy, Crown } from "lucide-react";
import { useToast } from "@femxo/ui";
import { formatINR } from "@femxo/shared";
import type { PublicCoupon } from "@femxo/shared/contracts";
import { t } from "@/i18n";

/** The coupon's terms in words, from what the API sent and nothing else: "10% off up to ₹100 on orders above ₹500". */
export function couponTerms(c: Pick<PublicCoupon, "kind" | "percentBp" | "fixedPaise" | "maxDiscountPaise" | "minOrderPaise">): string {
  const off =
    c.kind === "percent" && c.percentBp
      ? t("campaign.coupon.percentOff", { percent: c.percentBp / 100 }) + (c.maxDiscountPaise ? ` ${t("campaign.coupon.upTo", { amount: formatINR(c.maxDiscountPaise) })}` : "")
      : c.fixedPaise
        ? t("campaign.coupon.amountOff", { amount: formatINR(c.fixedPaise) })
        : "";
  return off + (c.minOrderPaise > 0 ? ` ${t("campaign.coupon.minOrder", { amount: formatINR(c.minOrderPaise) })}` : "");
}

/** The campaign's coupons as chips: the code, its terms, one tap to copy. It is applied at checkout, where the server checks it again. */
export function CouponStrip({ title, coupons }: { title?: string; coupons: readonly PublicCoupon[] }) {
  const toast = useToast();
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast(t("campaign.coupon.copied", { code }));
    } catch {
      toast(t("campaign.coupon.copyFailed", { code }), { tone: "error" });
    }
  };
  return (
    <section aria-label={title ?? t("campaign.coupon.title")} className="mx-auto w-full max-w-7xl px-4 pt-6">
      <h2 className="mb-3 font-display text-xl font-semibold tracking-tight md:text-2xl">{title ?? t("campaign.coupon.title")}</h2>
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {coupons.map((c) => (
          <li key={c.id} className="w-64 flex-none snap-start md:w-auto">
            <button
              type="button"
              onClick={() => void copy(c.code)}
              aria-label={t("campaign.coupon.copy", { code: c.code })}
              className="flex h-full w-full cursor-pointer flex-col gap-1 rounded-card border border-dashed border-line-input bg-campaign-soft p-4 text-left text-on-campaign-soft transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-focus"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display text-lg font-bold tracking-wider">{c.code}</span>
                <Copy size={16} aria-hidden="true" />
              </span>
              <span className="text-sm">{couponTerms(c)}</span>
              {c.primeOnly ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold">
                  <Crown size={14} aria-hidden="true" />
                  {t("campaign.coupon.primeOnly")}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
