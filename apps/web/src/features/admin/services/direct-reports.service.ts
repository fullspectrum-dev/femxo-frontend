import { api } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../data/records";
import { pageOf } from "./shared";
import type { LiveService } from "./types";

/*
 * The two live reports (/reports/orders, /reports/cod-collections): rows on screen, page by page, inside the caller's
 * territories, with totals for the whole filter and a CSV export (/export, up to 10 000 rows). The background report jobs
 * on the Reports tab are for the heavier summaries.
 */

/** India-time days (YYYY-MM-DD, both included) → the API's UTC instants (`from` included, `to` excluded). Last 30 days when unset. */
export function rangeOf(from?: string, to?: string): { from: string; to: string } {
  const day = /^\d{4}-\d{2}-\d{2}$/;
  const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
  const last = to && day.test(to) ? to : today;
  const first = from && day.test(from) ? from : new Date(Date.parse(`${last}T00:00:00Z`) - 29 * 86_400_000).toISOString().slice(0, 10);
  const start = new Date(`${first}T00:00:00+05:30`);
  const end = new Date(Date.parse(`${last}T00:00:00+05:30`) + 86_400_000);
  return { from: start.toISOString(), to: end.toISOString() };
}

const lastOf = (path: string[]) => path[path.length - 1] ?? "—";

interface ApiOrderRow {
  id: string;
  orderNumber: string;
  placedAt: string;
  status: string;
  ownerDealerId: string | null;
  ownerSubDealerId: string | null;
  itemCount: number;
  deliveryChargePaise: number;
  territoryPath: string[];
  createdBy: string;
}

export const orderReportService: LiveService = {
  actions: [],
  searchPlaceholder: "Filter this page by order number…",
  async list({ q, status, cursor, limit, from, to }) {
    const res = await api.get<{ items: ApiOrderRow[]; nextCursor: string | null }>("/reports/orders", { ...rangeOf(from, to), status, cursor, limit });
    const needle = q?.trim().toLowerCase();
    const rows: RecordRow[] = res.items
      .filter((o) => !needle || o.orderNumber.toLowerCase().includes(needle))
      .map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        placedAt: o.placedAt,
        items: o.itemCount,
        delivery: o.deliveryChargePaise,
        owner: o.ownerSubDealerId ?? o.ownerDealerId ?? (o.createdBy.startsWith("customer:") ? "Customer app" : "Company"),
        place: lastOf(o.territoryPath),
        // Order statuses (placed, completed, cancelled, pending_payment…) are all badge keys.
        status: o.status as RecordRow["status"],
      }));
    return pageOf(rows, res.nextCursor);
  },
};

interface ApiCollectionRow {
  id: string;
  orderId: string;
  orderNumber: string;
  recordedAt: string;
  method: "cash" | "upi" | "online";
  amountPaise: number;
  reference: string | null;
  recordedBy: string;
  territoryPath: string[];
}

const METHOD_LABEL = { cash: "Cash", upi: "UPI", online: "Online" } as const;

export const codReportService: LiveService = {
  actions: [],
  searchPlaceholder: "Filter this page by order number or reference…",
  async list({ q, cursor, limit, from, to, choice }) {
    const res = await api.get<{ items: ApiCollectionRow[]; nextCursor: string | null }>("/reports/cod-collections", { ...rangeOf(from, to), method: choice, cursor, limit });
    const needle = q?.trim().toLowerCase();
    const rows: RecordRow[] = res.items
      .filter((c) => !needle || [c.orderNumber, c.reference].some((v) => String(v ?? "").toLowerCase().includes(needle)))
      .map((c) => ({
        id: c.id,
        orderNumber: c.orderNumber,
        recordedAt: c.recordedAt,
        method: METHOD_LABEL[c.method] ?? c.method,
        amount: c.amountPaise,
        reference: c.reference,
        place: lastOf(c.territoryPath),
        status: "posted",
      }));
    return pageOf(rows, res.nextCursor);
  },
};
