import type { StatusKey } from "@/components/admin-ui";
import type { ModuleSpec, ViewSpec } from "../types";
import { archiveActions, destructive, steps } from "./shared";

// Stock, transfers and warehouses.

const warehousesView: ViewSpec = {
  key: "warehouses",
  label: "Warehouses",
  dataset: "warehouses",
  entity: "warehouse",
  searchPlaceholder: "Search warehouses",
  searchKeys: ["name", "code", "address"],
  columns: [
    { key: "name", header: "Warehouse", primary: true, sub: "code" },
    { key: "address", header: "Address", hideOnMobile: true },
    { key: "created", header: "Opened", format: "date", hideOnMobile: true },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["active", "archived"],
  details: [
    { label: "Code", key: "code" },
    { label: "Address", key: "address" },
    { label: "Opened", key: "created", format: "date" },
  ],
  recordName: (r) => `${r.code} · ${r.name}`,
  note: () => "Only a warehouse that holds no stock can be archived.",
  actions: archiveActions("warehouse", "No stock can be received or sent from it until restored."),
  empty: { title: "No warehouses yet", message: "Add a dark store or depot to start holding stock." },
};

export const warehouseModule: ModuleSpec = {
  key: "warehouse",
  title: "Warehouse & Inventory",
  description: "Stock comes from an append-only ledger. Corrections are adjustments, never edits.",
  views: [
    {
      key: "stock",
      label: "Stock",
      dataset: "stock",
      entity: "stock line",
      searchPlaceholder: "Search product, batch or warehouse",
      searchKeys: ["product", "batch", "warehouse"],
      columns: [
        { key: "product", header: "Product", primary: true, sortable: true, sub: "batch" },
        { key: "warehouse", header: "Warehouse", sortable: true },
        { key: "qty", header: "Units", format: "count", sortable: true },
        { key: "expiry", header: "Expiry", format: "date", sortable: true, hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["healthy", "low_stock", "expiring", "out_of_stock"],
      details: [
        { label: "Warehouse", key: "warehouse" },
        { label: "Batch", key: "batch" },
        { label: "Units", key: "qty", format: "count" },
        { label: "Expiry", key: "expiry", format: "date" },
      ],
      recordName: (r) => `${r.product} · ${r.batch}`,
      subtitle: (r) => String(r.warehouse),
      note: () => "Balances are derived from the stock ledger. To change them, request a transfer or an adjustment.",
      readOnly: true,
      empty: { title: "No stock yet", message: "Receive goods into a warehouse to see stock here." },
    },
    {
      key: "transfers",
      label: "Transfers",
      dataset: "transfers",
      entity: "transfer",
      searchPlaceholder: "Search TR number or warehouse",
      searchKeys: ["code", "from", "to", "requestedBy"],
      columns: [
        { key: "code", header: "Transfer", primary: true, sortable: true },
        { key: "from", header: "From" },
        { key: "to", header: "To" },
        { key: "units", header: "Units", format: "count", sortable: true },
        { key: "date", header: "Requested", format: "date", sortable: true, hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["requested", "approved", "in_transit", "received", "cancelled"],
      details: [
        { label: "From", key: "from" },
        { label: "To", key: "to" },
        { label: "Lines", key: "lines", format: "count" },
        { label: "Units", key: "units", format: "count" },
        { label: "Requested by", key: "requestedBy" },
        { label: "Requested", key: "date", format: "date" },
      ],
      recordName: (r) => `${r.code} · ${r.from} → ${r.to}`,
      timeline: {
        label: "Transfer progress",
        steps: (r) => {
          const labels = ["Requested", "Approved", "Dispatched", "Received"];
          const index = { requested: 1, approved: 2, in_transit: 3, received: 4 } as Partial<Record<StatusKey, number>>;
          if (r.status === "cancelled") return steps(labels, 1, { failed: true, metas: { 1: "Cancelled" } });
          return steps(labels, index[r.status] ?? 0);
        },
      },
      note: (r) => (r.status === "requested" ? "Four-eyes rule: the approver must be different from the requester." : null),
      actions: [
        { key: "approve", label: "Approve", from: ["requested"], to: "approved", variant: "primary", toast: (r) => `${r.code} approved.` },
        { key: "dispatch", label: "Dispatch", from: ["approved"], to: "in_transit", variant: "primary", toast: (r) => `${r.code} dispatched. Stock ledger updated.` },
        { key: "receive", label: "Mark received", from: ["in_transit"], to: "received", variant: "primary", toast: (r) => `${r.code} received. Stock ledger updated.` },
        {
          key: "cancel", label: "Cancel transfer", from: ["requested", "approved"], to: "cancelled", variant: "danger",
          confirm: destructive("Cancel transfer", "Only possible before dispatch. No stock has moved yet.", "Cancel transfer"),
          toast: (r) => `${r.code} cancelled.`,
        },
      ],
      empty: { title: "No transfers yet", message: "Request a transfer to move stock between warehouses." },
    },
    {
      key: "adjustments",
      label: "Adjustments",
      dataset: "adjustments",
      entity: "adjustment",
      searchPlaceholder: "Search ADJ number or reason",
      searchKeys: ["code", "warehouse", "type", "reason"],
      columns: [
        { key: "code", header: "Adjustment", primary: true, sortable: true },
        { key: "warehouse", header: "Warehouse" },
        { key: "type", header: "Type" },
        { key: "units", header: "Units", format: "units", sortable: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["submitted", "posted", "rejected"],
      details: [
        { label: "Warehouse", key: "warehouse" },
        { label: "Type", key: "type" },
        { label: "Units", key: "units", format: "units" },
        { label: "Reason", key: "reason" },
        { label: "Requested by", key: "requestedBy" },
      ],
      recordName: (r) => `${r.code} · ${r.type}`,
      note: () => "Posted adjustments are permanent ledger entries. Mistakes are fixed with a new adjustment.",
      actions: [
        { key: "approve", label: "Approve & post", from: ["submitted"], to: "posted", variant: "primary", toast: (r) => `${r.code} posted to the stock ledger.` },
        {
          key: "reject", label: "Reject", from: ["submitted"], to: "rejected", variant: "danger",
          confirm: destructive("Reject adjustment", "Nothing is posted to the stock ledger.", "Reject"),
          toast: (r) => `${r.code} rejected.`,
        },
      ],
      empty: { title: "No adjustments", message: "Damage, expiry and count corrections appear here." },
    },
    warehousesView,
  ],
};
