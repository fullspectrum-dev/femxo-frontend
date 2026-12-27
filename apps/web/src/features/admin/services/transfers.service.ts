import { api, idempotencyKey } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../data/records";
import { userNames, warehouseNames } from "./lookups";
import type { LiveService } from "./types";

interface ApiTransfer {
  id: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  status: "draft" | "in_transit" | "received" | "cancelled";
  reference: string | null;
  lines: { variantId: string; quantity: number; legs: { batchId: string | null; outstanding: number }[] }[];
  createdBy: string;
  createdAt: string;
}

// A "draft" transfer is created and waiting to be sent: the panel's "approved" state (dispatch or cancel).
const STATUS = { draft: "approved", in_transit: "in_transit", received: "received", cancelled: "cancelled" } as const;

function toRow(t: ApiTransfer, names: Map<string, string>, people: Map<string, string>): RecordRow {
  return {
    id: t.id,
    code: t.reference ?? `TR-${t.id.slice(-6).toUpperCase()}`,
    from: names.get(t.fromWarehouseId) ?? "—",
    to: names.get(t.toWarehouseId) ?? "—",
    lines: t.lines.length,
    units: t.lines.reduce((sum, line) => sum + line.quantity, 0),
    requestedBy: people.get(t.createdBy) ?? "—",
    date: t.createdAt.slice(0, 10),
    status: STATUS[t.status],
  };
}

const warehouses = () => warehouseNames().catch(() => new Map<string, string>());
const people = () => userNames().catch(() => new Map<string, string>());

/** The panel's status words back to the API's: "approved" is a draft transfer waiting to be sent. */
const API_STATUS: Record<string, ApiTransfer["status"]> = { approved: "draft", in_transit: "in_transit", received: "received", cancelled: "cancelled" };

/** The transfer list's filters as the API wants them: status, either-end warehouse, ID or reference prefix, and the days created. */
export function transferQuery(f: { q?: string; status?: string; choice?: string; from?: string; to?: string }) {
  return { status: f.status ? API_STATUS[f.status] : undefined, warehouseId: f.choice || undefined, q: f.q?.trim() || undefined, from: f.from || undefined, to: f.to || undefined };
}

export const transfersService: LiveService = {
  actions: ["dispatch", "receive", "cancel"],
  searchPlaceholder: "Transfer ID or reference (starts with)",
  viewPatch: {
    dateRange: true,
    statuses: ["approved", "in_transit", "received", "cancelled"],
    choiceFilter: { label: "Warehouse", all: "All warehouses", options: async () => [...(await warehouses()).entries()].map(([value, label]) => ({ value, label })) },
  },
  async list({ q, status, cursor, limit, choice, from, to }) {
    const res = await api.get<{ transfers: ApiTransfer[]; nextCursor: string | null }>("/inventory/transfers", { ...transferQuery({ q, status, choice, from, to }), cursor, limit });
    const [names, who] = await Promise.all([warehouses(), people()]);
    return { items: res.transfers.map((t) => toRow(t, names, who)), nextCursor: res.nextCursor, total: null };
  },
  async transition(row, actionKey) {
    const key = { "Idempotency-Key": idempotencyKey() };
    let res: { transfer: ApiTransfer };
    if (actionKey === "dispatch") {
      res = await api.post(`/inventory/transfers/${row.id}/dispatch`, {}, key);
    } else if (actionKey === "cancel") {
      res = await api.post(`/inventory/transfers/${row.id}/cancel`, { reason: "Cancelled from the admin panel" }, key);
    } else {
      // Receive everything still on the road, batch by batch.
      const { transfer } = await api.get<{ transfer: ApiTransfer }>(`/inventory/transfers/${row.id}`);
      const receipts = transfer.lines.flatMap((line) =>
        line.legs
          .filter((leg) => leg.outstanding > 0)
          .map((leg) => ({ variantId: line.variantId, ...(leg.batchId ? { batchId: leg.batchId } : {}), quantity: leg.outstanding }))
      );
      res = await api.post(`/inventory/transfers/${row.id}/receive`, { receipts }, key);
    }
    return toRow(res.transfer, await warehouses(), await people());
  },
};
