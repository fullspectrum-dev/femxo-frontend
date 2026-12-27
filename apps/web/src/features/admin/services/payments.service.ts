import dynamic from "next/dynamic";
import { api } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../data/records";
import { executeRefund, isOlder, processOrderRefund, scan } from "./payments.api";
import type { ApiPage } from "./payments.api";
import { interpretSearch, matchesPayment, matchesRefund, orderRefundRow, orderRefundToast, paymentRow, refundRow } from "./payments.mappers";
import type { ApiOrderRefund, ApiPayment, ApiRefund } from "./payments.mappers";
import { pageOf } from "./shared";
import type { LiveService } from "./types";

// Drawer panels and whole-screen views load when shown, not with every module page.
const PaymentDetail = dynamic(() => import("../modules/extras/PaymentExtras").then((m) => m.PaymentDetail));
const PaymentSummaryBanner = dynamic(() => import("../modules/extras/PaymentExtras").then((m) => m.PaymentSummaryBanner));
const RefundDetail = dynamic(() => import("../modules/extras/PaymentExtras").then((m) => m.RefundDetail));

/*
 * The payments and refunds lists. The API filters payments by status, customer, reference and "flagged" only.
 * Search, days and amounts are applied here, on pages read newest first (see `scan`).
 */

const PAGE = 100;
const fromTo = (from?: string, to?: string) => ({ from: from || undefined, to: to || undefined });

export const paymentsService: LiveService = {
  actions: [],
  searchPlaceholder: "Payment, order or Razorpay ID · reference · customer ID",
  viewPatch: { extra: PaymentDetail, banner: PaymentSummaryBanner },
  async list({ q, status, cursor, limit, flags, from, to, minPaise, maxPaise }) {
    const search = interpretSearch(q);
    // Status, customer, reference, flagged, days and amounts are the API's. Only a text search over provider IDs is done here.
    const base = {
      status,
      customerId: search.customerId,
      reference: search.reference,
      flagged: flags?.includes("flagged") ? "true" : undefined,
      ...fromTo(from, to),
      minAmountPaise: minPaise,
      maxAmountPaise: maxPaise,
    };
    if (!search.needle) {
      const res = await api.get<ApiPage<ApiPayment>>("/payments", { ...base, cursor, limit });
      return pageOf(res.items.map(paymentRow), res.nextCursor);
    }
    const needle = search.needle;
    const res = await scan<ApiPayment>((c, l) => api.get<ApiPage<ApiPayment>>("/payments", { ...base, cursor: c, limit: l }), (p) => matchesPayment(p, { needle }), {
      cursor: cursor ?? null,
      want: limit,
      limit: PAGE,
      olderThanFrom: isOlder,
    });
    return pageOf(res.items.map(paymentRow), res.nextCursor);
  },
};

export const refundsService: LiveService = {
  actions: ["execute"],
  searchPlaceholder: "Refund, payment or Razorpay refund ID · reason",
  viewPatch: { extra: RefundDetail },
  async list({ q, status, cursor, limit, from, to, minPaise, maxPaise }) {
    const filter = { needle: q?.trim().toLowerCase() || undefined, ...fromTo(from, to), minPaise, maxPaise };
    const read = (c: string | null, l: number) => api.get<ApiPage<ApiRefund>>("/payments/refunds", { status, cursor: c, limit: l });
    if (!filter.needle && !filter.from && !filter.to && filter.minPaise === undefined && filter.maxPaise === undefined) {
      const res = await read(cursor ?? null, limit);
      return pageOf(res.items.map(refundRow), res.nextCursor);
    }
    const res = await scan<ApiRefund>(read, (r) => matchesRefund(r, filter), { cursor: cursor ?? null, want: limit, limit: PAGE, from, olderThanFrom: isOlder });
    return pageOf(res.items.map(refundRow), res.nextCursor);
  },
  async transition(row): Promise<RecordRow> {
    return refundRow(await executeRefund(row.id));
  },
};


// ---------- Order refunds (money owed back for an order) ----------

export const orderRefundsService: LiveService = {
  actions: ["process", "approver", "retry"],
  searchPlaceholder: "Filter the order refunds on this page…",
  async list({ q, status, cursor, limit }) {
    const res = await api.get<ApiPage<ApiOrderRefund>>("/payments/order-refunds", { status, cursor, limit });
    const needle = q?.trim().toLowerCase();
    const rows = res.items.map(orderRefundRow).filter((r) => !needle || [r.code, r.orderId, r.providerPaymentId, r.reason].some((v) => String(v ?? "").toLowerCase().includes(needle)));
    return pageOf(rows, res.nextCursor);
  },
  async transition(row, actionKey, _to, context): Promise<RecordRow> {
    const body = actionKey === "retry" ? { retry: true } : actionKey === "approver" ? { assignedTo: context?.picked } : {};
    const { orderRefund } = await processOrderRefund(row.id, body);
    const updated = orderRefundRow(orderRefund);
    return { ...updated, toast: orderRefundToast(orderRefund.status, String(updated.code)) };
  },
};
