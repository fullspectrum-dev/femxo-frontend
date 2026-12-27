import { api } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../data/records";
import type { CreateSpec } from "../modules/types";
import { dayOf, pageOf } from "./shared";
import type { LiveService } from "./types";

/*
 * Coupons against femxo-backend (/coupons). A coupon starts as a draft; activating it lets customers use it at checkout,
 * pausing stops new use (uses so far are kept). Its terms never change once made: a different offer is a new coupon.
 */

interface ApiCoupon {
  id: string;
  code: string;
  kind: "percent" | "fixed";
  percentBp: number | null;
  fixedPaise: number | null;
  maxDiscountPaise: number | null;
  minOrderPaise: number;
  validFrom: string;
  validUntil: string;
  maxRedemptions: number | null;
  redeemed: number;
  perCustomerLimit: number;
  customerId: string | null;
  appliesTo: { primeOnly?: boolean; categoryIds?: string[]; productIds?: string[] } | null;
  source: "campaign" | "referral_reward" | "manual";
  status: "draft" | "active" | "paused" | "expired";
  createdAt: string;
}

const SOURCE_LABEL = { campaign: "Campaign", referral_reward: "Referral reward", manual: "Manual" } as const;

export function couponRow(c: ApiCoupon): RecordRow {
  const value = c.kind === "percent" ? `${(c.percentBp ?? 0) / 100}% off` : `₹${((c.fixedPaise ?? 0) / 100).toLocaleString("en-IN")} off`;
  return {
    id: c.id,
    code: c.code,
    value,
    cap: c.maxDiscountPaise,
    minOrder: c.minOrderPaise,
    validFrom: dayOf(c.validFrom),
    validUntil: dayOf(c.validUntil),
    used: c.maxRedemptions === null ? `${c.redeemed}` : `${c.redeemed} / ${c.maxRedemptions}`,
    perCustomer: c.perCustomerLimit,
    audience: [c.customerId ? "One customer" : "Everyone", c.appliesTo?.primeOnly ? "Prime only" : null].filter(Boolean).join(" · "),
    source: SOURCE_LABEL[c.source],
    created: dayOf(c.createdAt),
    status: c.status,
  };
}

const KINDS = { "Percent off": "percent", "Fixed amount off (₹)": "fixed" } as const;
const YES_NO = ["No", "Yes"] as const;
const day = /^\d{4}-\d{2}-\d{2}$/;
const paise = (rupeesText: string | undefined) => Math.round(Number(rupeesText) * 100);

const couponCreate: CreateSpec = {
  label: "New coupon",
  title: "New coupon",
  description: "It starts as a draft: activate it when it should go live. Its terms can't be changed later, so check them before saving.",
  fields: [
    { name: "code", label: "Code", kind: "text", uppercase: true, helper: "Optional: 4 to 20 letters and digits. Left empty, one is made up.", pattern: { regex: /^[A-Za-z0-9]{4,20}$/, message: "4 to 20 letters and digits." } },
    { name: "kind", label: "Discount type", kind: "select", required: true, options: Object.keys(KINDS) },
    { name: "value", label: "Discount (percent, or ₹ for a fixed amount)", kind: "number", required: true, min: 1 },
    { name: "maxDiscount", label: "Most it can take off (₹)", kind: "money", helper: "Optional cap, mostly for percent coupons." },
    { name: "minOrder", label: "Smallest order it works on (₹)", kind: "money", helper: "Optional. 0 means any order." },
    { name: "validFrom", label: "Valid from (YYYY-MM-DD)", kind: "text", required: true, pattern: { regex: day, message: "Write it as 2026-12-01." } },
    { name: "validUntil", label: "Valid until (YYYY-MM-DD, included)", kind: "text", required: true, pattern: { regex: day, message: "Write it as 2026-12-31." } },
    { name: "maxRedemptions", label: "Total uses allowed", kind: "number", min: 1, helper: "Optional. Empty means no overall limit." },
    { name: "perCustomerLimit", label: "Uses per customer", kind: "number", min: 1, helper: "Optional. 1 when empty." },
    { name: "primeOnly", label: "Prime members only", kind: "select", options: YES_NO },
  ],
  validate: (v) => {
    const errors: Record<string, string> = {};
    if (v.kind === "Percent off" && Number(v.value) > 100) errors.value = "A percentage is at most 100.";
    if (day.test(v.validFrom ?? "") && day.test(v.validUntil ?? "") && v.validUntil! < v.validFrom!) errors.validUntil = "Must be on or after the start day.";
    return errors;
  },
  status: "draft",
  toRow: (v) => v,
  toast: () => "Coupon saved as a draft. Activate it to let customers use it.",
};

export const couponsService: LiveService = {
  canCreate: true,
  createSpec: couponCreate,
  actions: ["activate", "pause"],
  searchPlaceholder: "Filter the coupons on this page by code…",
  async list({ q, status, cursor, limit }) {
    const res = await api.get<{ items: ApiCoupon[]; nextCursor: string | null }>("/coupons", { status, cursor, limit });
    const needle = q?.trim().toLowerCase();
    return pageOf(res.items.map(couponRow).filter((r) => !needle || String(r.code).toLowerCase().includes(needle)), res.nextCursor);
  },
  async create(values) {
    const text = (key: string) => String(values[key] ?? "").trim();
    const kind = KINDS[text("kind") as keyof typeof KINDS] ?? "percent";
    const body: Record<string, unknown> = {
      kind,
      ...(kind === "percent" ? { percentBp: Math.round(Number(values.value) * 100) } : { fixedPaise: paise(text("value")) }),
      // India time: the first day starts at midnight, the last day is included to its end.
      validFrom: `${text("validFrom")}T00:00:00+05:30`,
      validUntil: `${text("validUntil")}T23:59:59+05:30`,
      ...(text("code") ? { code: text("code").toUpperCase() } : {}),
      ...(text("maxDiscount") ? { maxDiscountPaise: paise(text("maxDiscount")) } : {}),
      ...(text("minOrder") ? { minOrderPaise: paise(text("minOrder")) } : {}),
      ...(text("maxRedemptions") ? { maxRedemptions: Number(text("maxRedemptions")) } : {}),
      ...(text("perCustomerLimit") ? { perCustomerLimit: Number(text("perCustomerLimit")) } : {}),
      ...(text("primeOnly") === "Yes" ? { appliesTo: { primeOnly: true } } : {}),
    };
    return couponRow((await api.post<{ coupon: ApiCoupon }>("/coupons", body)).coupon);
  },
  async transition(row, actionKey) {
    return couponRow((await api.post<{ coupon: ApiCoupon }>(`/coupons/${row.id}/${actionKey === "pause" ? "pause" : "activate"}`, {})).coupon);
  },
};
