import dynamic from "next/dynamic";
import { api, idempotencyKey } from "@/lib/api";
import type { RecordRow } from "../data/records";
import type { CreateSpec } from "../modules/types";
import { userNames, variantInfo, variantTitle, warehouseNames } from "./lookups";
import { pageOf } from "./shared";
import type { LiveService } from "./types";

// Drawer panels and whole-screen views load when shown, not with every module page.
const StockMove = dynamic(() => import("../modules/extras/StockMove").then((m) => m.StockMove));

/*
 * Stock balances and the stock ledger against femxo-backend (/inventory). The API lists balances
 * and ledger rows one warehouse at a time, so the panel walks the caller's warehouses in order and
 * keeps "which warehouse, which cursor" in its own cursor ("2|abc").
 */

type Fetched<T> = { rows: T[]; nextCursor: string | null };

/** Pages through every warehouse in turn, returning the first page that has rows. */
export async function acrossWarehouses<T>(
  warehouseIds: readonly string[],
  cursor: string | null | undefined,
  fetchOne: (warehouseId: string, cursor: string | null) => Promise<Fetched<T>>
): Promise<Fetched<T>> {
  let index = 0;
  let inner: string | null = null;
  if (cursor) {
    const [i, ...rest] = cursor.split("|");
    index = Number(i) || 0;
    inner = rest.join("|") || null;
  }
  while (index < warehouseIds.length) {
    const page = await fetchOne(warehouseIds[index]!, inner);
    const hasMoreHere = page.nextCursor !== null;
    const next = hasMoreHere ? `${index}|${page.nextCursor}` : index + 1 < warehouseIds.length ? `${index + 1}|` : null;
    if (page.rows.length > 0 || hasMoreHere) return { rows: page.rows, nextCursor: next };
    index += 1;
    inner = null;
  }
  return { rows: [], nextCursor: null };
}

const safe = <T>(promise: Promise<Map<string, T>>) => promise.catch(() => new Map<string, T>());

// ---------- Stock (balances) ----------

interface ApiBalance {
  id: string;
  warehouseId: string;
  variantId: string;
  batchId: string | null;
  bucket: "available" | "quarantine";
  quantity: number;
}

const BUCKET_LABEL = { available: "Available", quarantine: "Quarantine" } as const;

export function balanceRow(b: ApiBalance, warehouses: Map<string, string>, variants: Awaited<ReturnType<typeof variantInfo>>): RecordRow {
  const info = variants.get(b.variantId);
  return {
    id: b.id,
    product: variantTitle(info),
    sku: info?.sku ?? "—",
    warehouse: warehouses.get(b.warehouseId) ?? "—",
    batch: b.batchId ? `…${b.batchId.slice(-6)}` : "Not batch-tracked",
    bucket: BUCKET_LABEL[b.bucket],
    qty: b.quantity,
    // Raw ids for the "Move stock" panel, which acts on exactly this balance.
    warehouseId: b.warehouseId,
    variantId: b.variantId,
    batchId: b.batchId,
    bucketKey: b.bucket,
    status: b.quantity <= 0 ? "out_of_stock" : b.bucket === "quarantine" ? "expiring" : "healthy",
  };
}

export const stockService: LiveService = {
  actions: [],
  searchPlaceholder: "Filter the stock on this page…",
  viewPatch: {
    searchKeys: ["product", "sku", "warehouse"],
    columns: [
      { key: "product", header: "Product", primary: true, sub: "sku" },
      { key: "warehouse", header: "Warehouse" },
      { key: "bucket", header: "Bucket", hideOnMobile: true },
      { key: "qty", header: "Units", format: "count" },
      { key: "status", header: "Status", format: "status" },
    ],
    statuses: ["healthy", "expiring", "out_of_stock"],
    details: [
      { label: "SKU", key: "sku" },
      { label: "Warehouse", key: "warehouse" },
      { label: "Batch", key: "batch" },
      { label: "Bucket", key: "bucket" },
      { label: "Units", key: "qty", format: "count" },
    ],
    recordName: (r) => `${r.product} · ${r.warehouse}`,
    extra: StockMove,
    note: () => "Quarantined stock is shown as 'Expiring' until the API reports expiry dates. Balances come from the stock ledger.",
  },
  async list({ q, status, cursor, limit }) {
    const [warehouses, variants] = await Promise.all([warehouseNames(), safe(variantInfo())]);
    const page = await acrossWarehouses([...warehouses.keys()], cursor, async (warehouseId, inner) => {
      const res = await api.get<{ balances: ApiBalance[]; nextCursor: string | null }>("/inventory/balances", { warehouseId, cursor: inner, limit });
      return { rows: res.balances, nextCursor: res.nextCursor };
    });
    const needle = q?.trim().toLowerCase();
    const rows = page.rows
      .map((b) => balanceRow(b, warehouses, variants))
      .filter((r) => (!status || r.status === status) && (!needle || [r.product, r.sku, r.warehouse].some((v) => String(v).toLowerCase().includes(needle))));
    return pageOf(rows, page.nextCursor);
  },
};

// ---------- Adjustments (the ledger, plus "record an adjustment") ----------

interface ApiLedgerEntry {
  id: string;
  movementId: string;
  type: string;
  warehouseId: string;
  variantId: string;
  bucket: "available" | "quarantine";
  quantity: number;
  balanceAfter: number;
  reason: string | null;
  actorId: string;
  at: string;
}

const MOVEMENT_LABEL: Record<string, string> = {
  stock_in: "Stock in",
  stock_out: "Stock out",
  damage: "Damage",
  write_off: "Write-off",
  quarantine: "Quarantine",
  quarantine_release: "Quarantine release",
  disposal: "Disposal",
  return_in: "Return in",
  return_out: "Return out",
  adjustment: "Count adjustment",
  reversal: "Reversal",
  transfer_out: "Transfer out",
  transfer_in: "Transfer in",
  transfer_cancel: "Transfer cancelled",
};

export function ledgerRow(e: ApiLedgerEntry, warehouses: Map<string, string>, variants: Awaited<ReturnType<typeof variantInfo>>, people: Map<string, string>): RecordRow {
  return {
    id: e.id,
    movementId: e.movementId,
    code: `MV-${e.movementId.slice(-6).toUpperCase()}`,
    warehouse: warehouses.get(e.warehouseId) ?? "—",
    product: variantTitle(variants.get(e.variantId)),
    type: MOVEMENT_LABEL[e.type] ?? e.type,
    units: e.quantity,
    after: e.balanceAfter,
    reason: e.reason,
    requestedBy: people.get(e.actorId) ?? "—",
    at: e.at,
    status: "posted",
  };
}

const MOVE_KINDS = {
  "Count adjustment": "adjustment",
  "Goods received (stock in)": "stock-in",
  "Stock out (first expiry first)": "stock-out",
} as const;
type MoveKind = (typeof MOVE_KINDS)[keyof typeof MOVE_KINDS];
const kindOf = (v: Record<string, unknown>): MoveKind => MOVE_KINDS[String(v.kind) as keyof typeof MOVE_KINDS] ?? "adjustment";

const adjustmentCreate: CreateSpec = {
  label: "Record movement",
  title: "Record stock movement",
  description:
    "Receive goods, send stock out, or correct a balance to what a count found. Each adds a ledger row; the history is kept. Damage, quarantine, returns and count corrections for batch-tracked products are on the balance itself, in the Stock tab.",
  fields: [
    { name: "kind", label: "Movement", kind: "select", required: true, options: Object.keys(MOVE_KINDS) },
    { name: "warehouse", label: "Warehouse", kind: "select", required: true, options: [] },
    { name: "variant", label: "Product pack", kind: "select", required: true, options: [] },
    { name: "quantity", label: "Units (for a count adjustment: the difference, negative for a shortage)", kind: "number", required: true },
    { name: "batchNo", label: "Batch number", kind: "text", uppercase: true, helper: "Goods received only: needed for batch-tracked products." },
    { name: "expiryDate", label: "Expiry date (YYYY-MM-DD)", kind: "text", helper: "Goods received only: needed for expiry-tracked products.", pattern: { regex: /^\d{4}-\d{2}-\d{2}$/, message: "Write it as 2027-03-31." } },
    { name: "reference", label: "Reference", kind: "text", helper: "Optional: invoice, GRN or challan number." },
    { name: "reason", label: "Reason", kind: "textarea", helper: "Needed for a count adjustment (3 to 200 characters).", pattern: { regex: /^[\s\S]{0,200}$/, message: "At most 200 characters." } },
  ],
  validate: (v) => {
    const kind = kindOf(v);
    const qty = Number(v.quantity);
    const errors: Record<string, string> = {};
    if (!Number.isInteger(qty)) errors.quantity = "Whole units only.";
    else if (kind === "adjustment" && qty === 0) errors.quantity = "A count that found no difference needs no adjustment.";
    else if (kind !== "adjustment" && qty <= 0) errors.quantity = "Give a positive number of units.";
    if (kind === "adjustment" && String(v.reason ?? "").trim().length < 3) errors.reason = "Say why the count differs (3 characters or more).";
    return errors;
  },
  status: "posted",
  toRow: (v) => v,
  toast: (v) => `${v.kind ?? "Movement"} posted to the stock ledger.`,
  prepare: async () => ({
    warehouse: [...(await warehouseNames()).values()],
    variant: [...(await variantChoices()).keys()],
  }),
};

/** "Sunflower oil · 1 l (FX-OIL-1L)" → variant id. */
async function variantChoices(): Promise<Map<string, string>> {
  const variants = await variantInfo();
  return new Map([...variants].map(([id, info]) => [`${variantTitle(info)} (${info.sku})`, id]));
}

export const adjustmentsService: LiveService = {
  canCreate: true,
  actions: ["reverse"],
  searchPlaceholder: "Filter the ledger on this page…",
  createSpec: adjustmentCreate,
  viewPatch: {
    label: "Ledger",
    entity: "ledger entry",
    searchKeys: ["code", "product", "warehouse", "type", "reason"],
    columns: [
      { key: "code", header: "Movement", primary: true, sub: "type" },
      { key: "product", header: "Product" },
      { key: "warehouse", header: "Warehouse", hideOnMobile: true },
      { key: "units", header: "Units", format: "units" },
      { key: "at", header: "When", format: "datetime", hideOnMobile: true },
    ],
    statuses: [],
    details: [
      { label: "Type", key: "type" },
      { label: "Product", key: "product" },
      { label: "Warehouse", key: "warehouse" },
      { label: "Units", key: "units", format: "units" },
      { label: "Balance after", key: "after", format: "count" },
      { label: "Reason", key: "reason" },
      { label: "Made by", key: "requestedBy" },
      { label: "When", key: "at", format: "datetime" },
    ],
    recordName: (r) => `${r.code} · ${r.type}`,
    note: () => "The ledger is append-only. A mistake is fixed by reversing the movement (a new, opposite row), never an edit.",
    actions: [
      {
        key: "reverse",
        label: "Reverse movement",
        from: ["posted"],
        variant: "danger",
        requires: "stock.adjust",
        confirm: { kind: "destructive", title: "Reverse this movement", description: "Posts the opposite movement so the balance is as it was before. Both rows stay in the ledger.", confirmLabel: "Reverse", reason: { label: "Why it is being reversed", min: 3 } },
        toast: (r) => `${r.code} reversed. A new ledger row was posted.`,
      },
    ],
    empty: { title: "No stock movements", message: "Receive stock or record an adjustment to start the ledger." },
  },
  async list({ q, cursor, limit }) {
    const [warehouses, variants, people] = await Promise.all([warehouseNames(), safe(variantInfo()), safe(userNames())]);
    const page = await acrossWarehouses([...warehouses.keys()], cursor, async (warehouseId, inner) => {
      const res = await api.get<{ entries: ApiLedgerEntry[]; nextCursor: string | null }>("/inventory/ledger", { warehouseId, cursor: inner, limit });
      return { rows: res.entries, nextCursor: res.nextCursor };
    });
    const needle = q?.trim().toLowerCase();
    const rows = page.rows
      .map((e) => ledgerRow(e, warehouses, variants, people))
      .filter((r) => !needle || [r.code, r.product, r.warehouse, r.type, r.reason].some((v) => String(v ?? "").toLowerCase().includes(needle)));
    return pageOf(rows, page.nextCursor);
  },
  async create(values) {
    const [warehouses, variants] = await Promise.all([warehouseNames(), variantChoices()]);
    const warehouseId = [...warehouses].find(([, name]) => name === values.warehouse)?.[0];
    const variantId = variants.get(String(values.variant));
    if (!warehouseId || !variantId) throw new Error("Choose a warehouse and a product pack from the lists.");
    const kind = kindOf(values);
    const text = (key: string) => String(values[key] ?? "").trim();
    const optional = (key: string, value = text(key)) => (value ? { [key]: value } : {});
    const body = {
      warehouseId,
      variantId,
      quantity: Number(values.quantity),
      ...optional("reason"),
      ...optional("reference"),
      ...(kind === "stock-in" ? { ...optional("batchNo", text("batchNo").toUpperCase()), ...optional("expiryDate") } : {}),
    };
    const path = kind === "adjustment" ? "/inventory/adjustments" : `/inventory/${kind}`;
    const res = await api.post<{ movement: { id?: string; movementId?: string } }>(path, body, { "Idempotency-Key": idempotencyKey() });
    const label = Object.entries(MOVE_KINDS).find(([, k]) => k === kind)?.[0] ?? "Movement";
    return {
      id: res.movement.id ?? res.movement.movementId ?? idempotencyKey(),
      code: "New",
      warehouse: String(values.warehouse),
      product: String(values.variant),
      type: label,
      units: kind === "stock-out" ? -Number(values.quantity) : Number(values.quantity),
      reason: text("reason") || null,
      at: new Date().toISOString(),
      status: "posted",
    };
  },
  async transition(row, _actionKey, _to, context) {
    if (!row.movementId) throw new Error("Reload the ledger and try again.");
    await api.post(`/inventory/movements/${row.movementId}/reverse`, { reason: context?.reason ?? "" }, { "Idempotency-Key": idempotencyKey() });
    return { ...row, reason: `Reversed: ${context?.reason ?? ""}` };
  },
};
