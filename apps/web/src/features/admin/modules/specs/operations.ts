import dynamic from "next/dynamic";
import type { StatusKey } from "@/components/admin-ui";
import type { ModuleSpec, ViewSpec } from "../types";
import { destructive, steps, withReason } from "./shared";

// Loaded when shown, not with every module page.
const CodReportBanner = dynamic(() => import("../extras/ReportExport").then((m) => m.CodReportBanner));
const OrdersReportBanner = dynamic(() => import("../extras/ReportExport").then((m) => m.OrdersReportBanner));
const DataChecks = dynamic(() => import("../extras/OpsPanels").then((m) => m.DataChecks));
const MyNotifications = dynamic(() => import("../extras/OpsPanels").then((m) => m.MyNotifications));

// Approvals, reports, notifications and integrations.

const approvalsView: ViewSpec = {
  key: "approvals",
  label: "Approval queue",
  dataset: "approvals",
  entity: "approval",
  searchPlaceholder: "Search request, maker or checker",
  searchKeys: ["kind", "subject", "maker", "checker"],
  columns: [
    { key: "kind", header: "Request", primary: true, sub: "subject" },
    { key: "maker", header: "Raised by", hideOnMobile: true },
    { key: "checker", header: "Assigned to" },
    { key: "due", header: "Due", format: "datetime", hideOnMobile: true },
    { key: "sla", header: "SLA" },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["pending", "approved", "rejected"],
  details: [
    { label: "Record", key: "subject" },
    { label: "Raised by (maker)", key: "maker" },
    { label: "Assigned to (checker)", key: "checker" },
    { label: "Due", key: "due", format: "datetime" },
    { label: "SLA", key: "sla" },
    { label: "Decided by", key: "decidedBy" },
    { label: "Decided", key: "decidedAt", format: "datetime" },
    { label: "Reason", key: "decision" },
  ],
  recordName: (r) => String(r.kind),
  subtitle: (r) => String(r.subject),
  note: (r) => (r.status === "pending" ? "Four-eyes rule: the person who raised a request can't decide it." : null),
  actions: [
    {
      key: "approve", label: "Approve", from: ["pending"], to: "approved", variant: "primary",
      confirm: withReason("financial", "Approve request", "The action it guards runs as soon as you approve.", "Approve", "Reason"),
      toast: (r) => `${r.kind} approved.`,
    },
    {
      key: "reject", label: "Reject", from: ["pending"], to: "rejected", variant: "danger",
      confirm: withReason("destructive", "Reject request", "Nothing it guards is carried out.", "Reject", "Reason"),
      toast: (r) => `${r.kind} rejected.`,
    },
  ],
  empty: { title: "Nothing waiting", message: "Requests that need a second person land here." },
  pageSize: 10,
};

export const approvalsModule: ModuleSpec = {
  key: "approvals",
  title: "Approvals",
  description: "Everything that needs a second pair of eyes. Decisions are written to the audit log.",
  views: [approvalsView],
};

export const reportsModule: ModuleSpec = {
  key: "reports",
  title: "Reports & Analytics",
  description: "Reports run in the background and stay downloadable for 7 days.",
  views: [
    {
      key: "orders-report",
      label: "Orders report",
      dataset: "orderReport",
      entity: "order",
      searchPlaceholder: "Filter this page by order number",
      searchKeys: ["orderNumber"],
      columns: [
        { key: "orderNumber", header: "Order", primary: true, sub: "owner" },
        { key: "placedAt", header: "Placed", format: "datetime" },
        { key: "items", header: "Items", format: "count", hideOnMobile: true },
        { key: "place", header: "Place", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["placed", "completed", "cancelled"],
      details: [
        { label: "Placed", key: "placedAt", format: "datetime" },
        { label: "Items", key: "items", format: "count" },
        { label: "Delivery charge", key: "delivery", format: "inr" },
        { label: "Seller", key: "owner" },
        { label: "Place", key: "place" },
      ],
      recordName: (r) => String(r.orderNumber),
      readOnly: true,
      dateRange: true,
      banner: OrdersReportBanner,
      empty: { title: "No orders in these days", message: "Choose other days, or another status." },
    },
    {
      key: "cod-report",
      label: "COD collections",
      dataset: "codReport",
      entity: "payment",
      searchPlaceholder: "Filter this page by order or reference",
      searchKeys: ["orderNumber", "reference"],
      columns: [
        { key: "orderNumber", header: "Order", primary: true, sub: "method" },
        { key: "recordedAt", header: "Recorded", format: "datetime" },
        { key: "amount", header: "Amount", format: "inr" },
        { key: "reference", header: "Reference", hideOnMobile: true },
      ],
      statuses: [],
      details: [
        { label: "Method", key: "method" },
        { label: "Amount", key: "amount", format: "inr" },
        { label: "Reference", key: "reference" },
        { label: "Recorded", key: "recordedAt", format: "datetime" },
        { label: "Place", key: "place" },
      ],
      recordName: (r) => `${r.orderNumber} · ${r.method}`,
      readOnly: true,
      dateRange: true,
      choiceFilter: {
        label: "Method",
        all: "All methods",
        options: async () => [
          { value: "cash", label: "Cash" },
          { value: "upi", label: "UPI" },
          { value: "online", label: "Online" },
        ],
      },
      banner: CodReportBanner,
      empty: { title: "No collections in these days", message: "Cash, UPI and online payments recorded for COD orders appear here." },
    },
    {
      key: "data-checks",
      label: "Data checks",
      dataset: "reports",
      entity: "data-checks",
      searchPlaceholder: "",
      searchKeys: [],
      columns: [],
      statuses: [],
      details: [],
      recordName: () => "",
      empty: { title: "", message: "" },
      custom: DataChecks,
    },
    {
      key: "reports",
      label: "Reports",
      dataset: "reports",
      entity: "report",
      searchPlaceholder: "Search reports",
      searchKeys: ["name", "requestedBy", "range"],
      columns: [
        { key: "name", header: "Report", primary: true, sortable: true, sub: "range" },
        { key: "format", header: "Format" },
        { key: "requestedBy", header: "Requested by", hideOnMobile: true },
        { key: "requested", header: "Requested", format: "datetime", sortable: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["queued", "processing", "completed", "failed", "expired"],
      details: [
        { label: "Range", key: "range" },
        { label: "Format", key: "format" },
        { label: "Requested by", key: "requestedBy" },
        { label: "Requested", key: "requested", format: "datetime" },
      ],
      recordName: (r) => String(r.name),
      timeline: {
        label: "Report progress",
        steps: (r) => {
          const labels = ["Queued", "Processing", "Ready to download"];
          if (r.status === "failed") return steps(labels, 1, { failed: true, metas: { 1: "Failed after 3 attempts" } });
          if (r.status === "expired") return steps(labels, 3, { metas: { 2: "File expired after 7 days" } });
          const index = { queued: 0, processing: 1, completed: 3 } as Partial<Record<StatusKey, number>>;
          return steps(labels, index[r.status] ?? 0);
        },
      },
      actions: [
        { key: "download", label: "Download", from: ["completed"], variant: "primary", toast: (r) => `Download link for "${r.name}" created (valid 5 minutes).` },
        { key: "retry", label: "Retry", from: ["failed"], to: "queued", variant: "secondary", toast: (r) => `"${r.name}" re-queued.` },
      ],
      empty: { title: "No reports yet", message: "Request a report to export data." },
    },
  ],
};

export const notificationsModule: ModuleSpec = {
  key: "notifications",
  title: "Notifications",
  description: "Outbound SMS and email, with delivery status, and the templates they use.",
  views: [
    {
      key: "my-notifications",
      label: "My notifications",
      dataset: "templates",
      entity: "my-notifications",
      searchPlaceholder: "",
      searchKeys: [],
      columns: [],
      statuses: [],
      details: [],
      recordName: () => "",
      empty: { title: "", message: "" },
      custom: MyNotifications,
    },
    {
      key: "deliveries",
      label: "Deliveries",
      dataset: "deliveries",
      entity: "delivery",
      searchPlaceholder: "Search template or recipient",
      searchKeys: ["template", "channel", "recipient"],
      columns: [
        { key: "template", header: "Template", primary: true, sortable: true, sub: "channel" },
        { key: "recipient", header: "Recipient (masked)" },
        { key: "attempts", header: "Attempts", format: "count" },
        { key: "at", header: "Time", format: "datetime", sortable: true, hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["queued", "sent", "delivered", "retrying", "failed", "dead_letter"],
      details: [
        { label: "Channel", key: "channel" },
        { label: "Recipient (masked)", key: "recipient" },
        { label: "Attempts", key: "attempts", format: "count" },
        { label: "Time", key: "at", format: "datetime" },
      ],
      recordName: (r) => `${r.template} · ${r.recipient}`,
      actions: [
        { key: "retry", label: "Retry now", from: ["dead_letter", "failed"], to: "queued", variant: "primary", toast: () => "Message re-queued. Written to audit log." },
      ],
      empty: { title: "No messages yet", message: "Messages sent by the platform appear here." },
    },
    {
      key: "templates",
      label: "Templates",
      dataset: "templates",
      entity: "template",
      searchPlaceholder: "Search templates",
      searchKeys: ["name", "key", "channel"],
      columns: [
        { key: "name", header: "Template", primary: true, sortable: true, sub: "key" },
        { key: "channel", header: "Channel" },
        { key: "dlt", header: "DLT template ID" },
        { key: "updated", header: "Updated", format: "date", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["active", "draft"],
      details: [
        { label: "Key", key: "key" },
        { label: "Channel", key: "channel" },
        { label: "DLT template ID", key: "dlt" },
        { label: "Updated", key: "updated", format: "date" },
      ],
      recordName: (r) => String(r.name),
      note: (r) => (r.channel === "SMS" ? "Indian SMS needs a DLT-registered template before it can be sent." : null),
      actions: [
        { key: "activate", label: "Activate", from: ["draft"], to: "active", variant: "primary", toast: (r) => `${r.name} activated.` },
      ],
      empty: { title: "No templates", message: "Templates define the text of each message." },
    },
  ],
};

export const integrationsModule: ModuleSpec = {
  key: "integrations",
  title: "API & Integrations",
  description: "Vendor connections and background jobs. Secrets are write-only and shown masked.",
  views: [
    {
      key: "integrations",
      label: "Integrations",
      dataset: "integrations",
      entity: "integration",
      searchPlaceholder: "Search integrations",
      searchKeys: ["name", "provider"],
      columns: [
        { key: "name", header: "Integration", primary: true, sub: "provider" },
        { key: "secret", header: "Secret" },
        { key: "queue", header: "Queue", hideOnMobile: true },
        { key: "lastSuccess", header: "Last success", format: "datetime" },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["enabled", "degraded", "disabled"],
      details: [
        { label: "Provider", key: "provider" },
        { label: "Secret", key: "secret" },
        { label: "Queue", key: "queue" },
        { label: "Last success", key: "lastSuccess", format: "datetime" },
      ],
      recordName: (r) => String(r.name),
      note: () => "Secrets are stored in the secrets manager. The panel never shows more than the last 4 characters.",
      actions: [
        {
          key: "rotate", label: "Rotate secret", from: ["enabled", "degraded"], variant: "danger",
          confirm: destructive("Rotate secret", "The old secret stops working immediately. Needs your 2FA code in the live panel.", "Rotate secret"),
          toast: (r) => `${r.name} secret rotated. Security event logged.`,
        },
        { key: "check", label: "Run health check", from: ["enabled", "degraded"], variant: "secondary", toast: (r) => `Health check queued for ${r.name}.` },
      ],
      empty: { title: "No integrations", message: "Connect a vendor to send SMS, e-invoices or payouts." },
    },
    {
      key: "dead-letters",
      label: "Failed jobs",
      dataset: "deadLetters",
      entity: "failed job",
      searchPlaceholder: "Search job or reason",
      searchKeys: ["job", "queue", "reason"],
      columns: [
        { key: "job", header: "Job", primary: true, sub: "queue" },
        { key: "reason", header: "Reason" },
        { key: "attempts", header: "Attempts", format: "count" },
        { key: "failedAt", header: "Failed", format: "datetime", sortable: true, hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["open", "retried"],
      details: [
        { label: "Queue", key: "queue" },
        { label: "Reason", key: "reason" },
        { label: "Attempts", key: "attempts", format: "count" },
        { label: "Failed", key: "failedAt", format: "datetime" },
      ],
      recordName: (r) => String(r.job),
      actions: [
        { key: "retry", label: "Retry job", from: ["open"], to: "retried", variant: "primary", toast: () => "Job re-queued. Written to audit log." },
      ],
      empty: { title: "No failed jobs", message: "Jobs that fail after every retry land here." },
    },
  ],
};
