import type { StatusKey } from "@/components/admin-ui";
import type { ModuleSpec, ViewSpec } from "../types";
import { destructive, financial, steps, withReason } from "./shared";

// Orders and what follows them: delivery runs, returns, COD recovery.

const routesView: ViewSpec = {
  key: "routes",
  label: "Delivery runs",
  dataset: "deliveryRoutes",
  entity: "route",
  searchPlaceholder: "Day, YYYY-MM-DD",
  searchKeys: ["name", "agent"],
  columns: [
    { key: "name", header: "Route", primary: true, sub: "agent" },
    { key: "stops", header: "Stops", format: "count" },
    { key: "delivered", header: "Delivered", format: "count" },
    { key: "failed", header: "Failed", format: "count", hideOnMobile: true },
    { key: "cash", header: "Cash at door", format: "inr", hideOnMobile: true },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["planned", "out", "closed"],
  details: [
    { label: "Delivery partner", key: "agent" },
    { label: "Day", key: "date", format: "date" },
    { label: "Stops", key: "stops", format: "count" },
    { label: "Delivered", key: "delivered", format: "count" },
    { label: "Failed", key: "failed", format: "count" },
    { label: "Still to go", key: "pending", format: "count" },
    { label: "Completion", key: "progress" },
    { label: "Cash taken at the door", key: "cash", format: "inr" },
  ],
  recordName: (r) => String(r.name),
  subtitle: (r) => `${r.agent} · ${r.date}`,
  timeline: {
    label: "Run progress",
    steps: (r) => steps(["Planned", "Out for delivery", "Closed"], r.status === "planned" ? 0 : r.status === "out" ? 1 : 3),
  },
  note: () => "Partners start and close runs from the delivery app; every stop is confirmed with the customer's OTP.",
  readOnly: true,
  empty: { title: "No runs on this day", message: "Runs planned for the day appear here. Try another date in the search box." },
  pageSize: 20,
};

const returnsView: ViewSpec = {
  key: "returns",
  label: "Returns",
  dataset: "returns",
  entity: "return",
  searchPlaceholder: "Search order or reason",
  searchKeys: ["order", "reason", "requestedBy"],
  columns: [
    { key: "order", header: "Order", primary: true, sub: "reason" },
    { key: "units", header: "Units", format: "count" },
    { key: "requestedBy", header: "Requested by", hideOnMobile: true },
    { key: "requested", header: "Requested", format: "datetime", hideOnMobile: true },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["requested", "approved", "rejected"],
  details: [
    { label: "Order", key: "order" },
    { label: "Units", key: "units", format: "count" },
    { label: "Reason", key: "reason" },
    { label: "Requested by", key: "requestedBy" },
    { label: "Requested", key: "requested", format: "datetime" },
    { label: "Decided by", key: "decidedBy" },
    { label: "Decision note", key: "decision" },
  ],
  recordName: (r) => `Return · ${r.order}`,
  note: (r) => (r.status === "requested" ? "The commission on these units is held until you decide." : null),
  actions: [
    {
      key: "approve", label: "Approve return", from: ["requested"], to: "approved", variant: "primary",
      confirm: withReason("destructive", "Approve return", "The units come back and their commission is reversed.", "Approve return", "Note for the audit log"),
      toast: (r) => `Return on ${r.order} approved.`,
    },
    {
      key: "reject", label: "Reject", from: ["requested"], to: "rejected", variant: "danger",
      confirm: withReason("destructive", "Reject return", "The held commission is released to the partner.", "Reject return", "Why it is rejected"),
      toast: (r) => `Return on ${r.order} rejected.`,
    },
  ],
  empty: { title: "No return requests", message: "Requests made inside the return window appear here." },
};

const codTasksView: ViewSpec = {
  key: "cod",
  label: "COD recovery",
  dataset: "codTasks",
  entity: "recovery task",
  searchPlaceholder: "Search order or partner",
  searchKeys: ["order", "owner"],
  columns: [
    { key: "order", header: "Order", primary: true, sub: "owner" },
    { key: "level", header: "Escalation", format: "count" },
    { key: "attempts", header: "Attempts", format: "count" },
    { key: "liability", header: "Liability", format: "inr", hideOnMobile: true },
    { key: "next", header: "Next action", format: "datetime", hideOnMobile: true },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["open", "escalated", "investigation", "liability", "recovered", "written_off", "closed"],
  details: [
    { label: "Partner", key: "owner" },
    { label: "Escalation level", key: "level", format: "count" },
    { label: "Attempts", key: "attempts", format: "count" },
    { label: "Last attempt", key: "lastAttempt" },
    { label: "Next action", key: "next", format: "datetime" },
    { label: "Findings", key: "findings" },
    { label: "Liable", key: "liable" },
    { label: "Liability", key: "liability", format: "inr" },
    { label: "Plan", key: "plan" },
    { label: "Opened", key: "created", format: "datetime" },
  ],
  recordName: (r) => `Recovery · ${r.order}`,
  timeline: {
    label: "Recovery progress",
    steps: (r) => {
      const labels = ["Collect", "Escalate", "Investigate", "Liability", "Settled"];
      const index = { open: 0, escalated: 1, investigation: 2, liability: 3, recovered: 5, written_off: 5, closed: 5 } as Partial<Record<StatusKey, number>>;
      return steps(labels, index[r.status] ?? 0);
    },
  },
  note: (r) => (r.status === "liability" ? "Recovery or write-off runs only after a different person approves it (maker-checker)." : null),
  actions: [
    {
      key: "attempt", label: "Log attempt", from: ["open", "escalated"], variant: "primary",
      confirm: withReason("destructive", "Log a collection attempt", "Recorded on the task with your name and the time.", "Log attempt", "What happened"),
      toast: (r) => `Attempt logged on ${r.order}.`,
    },
    {
      key: "escalate", label: "Escalate", from: ["open", "escalated"], to: "escalated", variant: "secondary",
      confirm: withReason("destructive", "Escalate recovery", "Raises the escalation level by one.", "Escalate", "Why it is escalated"),
      toast: (r) => `${r.order} escalated.`,
    },
    {
      key: "investigate", label: "Open investigation", from: ["open", "escalated"], to: "investigation", variant: "secondary",
      confirm: withReason("destructive", "Open an investigation", "Collection attempts stop while it is investigated.", "Open investigation", "Findings so far"),
      toast: (r) => `Investigation opened on ${r.order}.`,
    },
    {
      key: "execute", label: "Carry out approved plan", from: ["liability"], variant: "gold",
      confirm: financial("Carry out recovery", "Recovers the liability from the wallet or writes it off, as approved. This can't be undone.", "Carry it out", "liability"),
      toast: (r) => `${r.order} settled.`,
    },
  ],
  empty: { title: "No recovery tasks", message: "Orders that still owe money after delivery appear here." },
};

export const ordersModule: ModuleSpec = {
  key: "orders",
  title: "Orders & Delivery",
  description: "Orders from the customer app, field staff and partners, through to delivery.",
  views: [
    {
      key: "orders",
      label: "Orders",
      dataset: "orders",
      entity: "order",
      searchPlaceholder: "Search order number or buyer",
      searchKeys: ["code", "buyer", "district", "channel"],
      columns: [
        { key: "code", header: "Order", primary: true, sortable: true, sub: "buyer" },
        { key: "channel", header: "Channel" },
        { key: "district", header: "District", hideOnMobile: true },
        { key: "amount", header: "Amount", format: "inr", sortable: true },
        { key: "date", header: "Placed", format: "datetime", sortable: true, hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["placed", "confirmed", "packed", "dispatched", "delivered", "delivery_failed", "cancelled"],
      details: [
        { label: "Buyer", key: "buyer" },
        { label: "Channel", key: "channel" },
        { label: "District", key: "district" },
        { label: "Amount", key: "amount", format: "inr" },
        { label: "Payment", key: "payment" },
        { label: "Placed", key: "date", format: "datetime" },
      ],
      recordName: (r) => `${r.code} · ${r.buyer}`,
      timeline: {
        label: "Order progress",
        steps: (r) => {
          const labels = ["Placed", "Confirmed", "Packed", "Dispatched", "Delivered"];
          const index = { placed: 1, confirmed: 2, packed: 3, dispatched: 4, delivered: 5 } as Partial<Record<StatusKey, number>>;
          if (r.status === "cancelled") return steps(labels, 1, { failed: true, metas: { 1: "Cancelled" } });
          if (r.status === "delivery_failed") return steps(labels, 4, { failed: true, metas: { 4: "Delivery failed" } });
          return steps(labels, index[r.status] ?? 0);
        },
      },
      actions: [
        { key: "confirm", label: "Confirm", from: ["placed"], to: "confirmed", variant: "primary", toast: (r) => `${r.code} confirmed. Stock reserved.` },
        { key: "pack", label: "Mark packed", from: ["confirmed"], to: "packed", variant: "primary", toast: (r) => `${r.code} packed.` },
        { key: "dispatch", label: "Dispatch", from: ["packed"], to: "dispatched", variant: "primary", toast: (r) => `${r.code} dispatched. Invoice issued.` },
        { key: "deliver", label: "Mark delivered", from: ["dispatched"], to: "delivered", variant: "primary", toast: (r) => `${r.code} delivered.` },
        { key: "reattempt", label: "Re-attempt delivery", from: ["delivery_failed"], to: "dispatched", variant: "secondary", toast: (r) => `${r.code} sent out again.` },
        {
          key: "cancel", label: "Cancel order", from: ["placed", "confirmed"], to: "cancelled", variant: "danger",
          confirm: destructive("Cancel order", "Reserved stock is released and any payment is refunded.", "Cancel order", "amount"),
          toast: (r) => `${r.code} cancelled. Refund recorded.`,
        },
      ],
      empty: { title: "No orders yet", message: "Orders appear when customers, field staff or partners place them." },
      pageSize: 8,
    },
    routesView,
    returnsView,
    codTasksView,
  ],
};
