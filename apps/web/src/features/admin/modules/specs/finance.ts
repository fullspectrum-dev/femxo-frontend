import dynamic from "next/dynamic";
import type { StatusKey } from "@/components/admin-ui";
import { orderRefundApprovers } from "../../services/approvers";
import { ORDER_REFUND_NEXT_STEP } from "../../services/payments.mappers";
import type { OrderRefundStatus } from "../../services/payments.mappers";
import type { ModuleSpec, ViewSpec } from "../types";
import { destructive, financial, steps, withReason } from "./shared";

// Loaded when shown, not with every module page.
const CommissionLookup = dynamic(() => import("../extras/OpsPanels").then((m) => m.CommissionLookup));
const ReconciliationView = dynamic(() => import("../extras/ReconciliationView").then((m) => m.ReconciliationView));

// Billing, settlements, commission, payments and refunds.

const commissionView: ViewSpec = {
  key: "commission",
  label: "Commission plans",
  dataset: "commissionPlans",
  entity: "commission plan",
  searchPlaceholder: "Search plans",
  searchKeys: ["name", "scope"],
  columns: [
    { key: "name", header: "Plan", primary: true, sub: "scope" },
    { key: "model", header: "Model", hideOnMobile: true },
    { key: "dealerRate", header: "Dealer / pool" },
    { key: "subDealerRate", header: "Sub-dealer", hideOnMobile: true },
    { key: "live", header: "Live version" },
    { key: "status", header: "Latest", format: "status" },
  ],
  statuses: ["draft", "validated", "published"],
  details: [
    { label: "Applies to", key: "scope" },
    { label: "Latest version", key: "version" },
    { label: "Live version", key: "live" },
    { label: "Model", key: "model" },
    { label: "Dealer (or pool) rate", key: "dealerRate" },
    { label: "Sub-dealer rate", key: "subDealerRate" },
    { label: "Effective from", key: "from", format: "date" },
  ],
  recordName: (r) => `${r.name} · ${r.version}`,
  timeline: {
    label: "Latest version",
    steps: (r) => steps(["Draft", "Validated", "Published"], r.status === "draft" ? 0 : r.status === "validated" ? 1 : 3),
  },
  note: (r) => (r.status === "published" ? "A published version never changes. Corrections are a new version." : null),
  actions: [
    { key: "validate", label: "Validate", from: ["draft"], to: "validated", variant: "primary", toast: (r) => `${r.name} ${r.version} validated.` },
    {
      key: "publish", label: "Publish", from: ["validated"], to: "published", variant: "gold",
      confirm: withReason("financial", "Publish commission version", "Orders use these rates from the effective date. It can never be edited again.", "Publish", "Note for the audit log"),
      toast: (r) => `${r.name} ${r.version} published.`,
    },
  ],
  empty: { title: "No commission plans", message: "Plans decide what dealers and sub-dealers earn per order." },
};

export const billingModule: ModuleSpec = {
  key: "billing",
  title: "Billing & Invoices",
  description: "GST invoices and e-invoice (IRN) status. Issued invoices are corrected with credit notes.",
  views: [
    {
      key: "invoices",
      label: "Invoices",
      dataset: "invoices",
      entity: "invoice",
      searchPlaceholder: "Search invoice number or buyer",
      searchKeys: ["number", "buyer", "gstin"],
      columns: [
        { key: "number", header: "Invoice", primary: true, sortable: true, sub: "buyer" },
        { key: "issued", header: "Issued", format: "date", sortable: true },
        { key: "amount", header: "Amount", format: "inr", sortable: true },
        { key: "gstin", header: "Buyer GSTIN", hideOnMobile: true },
        { key: "status", header: "E-invoice", format: "status" },
      ],
      statuses: ["pending", "retrying", "generated", "dead_letter", "not_required", "cancelled"],
      details: [
        { label: "Buyer", key: "buyer" },
        { label: "Buyer GSTIN", key: "gstin" },
        { label: "Amount", key: "amount", format: "inr" },
        { label: "Issued", key: "issued", format: "date" },
      ],
      recordName: (r) => `${r.number} · ${r.buyer}`,
      note: (r) => (r.status === "generated" ? "An IRN can only be cancelled within 24 hours. After that, issue a credit note." : null),
      actions: [
        { key: "retry", label: "Retry e-invoice", from: ["dead_letter", "retrying"], to: "pending", variant: "primary", toast: (r) => `E-invoice for ${r.number} re-queued.` },
        {
          key: "cancel", label: "Cancel invoice", from: ["pending", "generated", "not_required"], to: "cancelled", variant: "danger",
          confirm: destructive("Cancel invoice", "The invoice number stays used. A cancelled IRN can't be reused.", "Cancel invoice", "amount"),
          toast: (r) => `${r.number} cancelled. Written to audit log.`,
        },
      ],
      empty: { title: "No invoices", message: "Invoices are issued when orders are dispatched." },
    },
  ],
};

export const financeModule: ModuleSpec = {
  key: "finance",
  title: "Finance & Wallet",
  description: "Partner wallets and settlements. Every rupee is a ledger entry; reversals add entries, never edit them.",
  views: [
    {
      key: "settlements",
      label: "Settlements",
      dataset: "settlements",
      entity: "settlement",
      searchPlaceholder: "Search ST number or partner",
      searchKeys: ["code", "partner", "period"],
      columns: [
        { key: "code", header: "Settlement", primary: true, sortable: true, sub: "partner" },
        { key: "period", header: "Period" },
        { key: "amount", header: "Amount", format: "inr", sortable: true },
        { key: "maker", header: "Created by", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["pending_review", "approved", "released", "paid", "failed", "reversed", "rejected"],
      details: [
        { label: "Partner", key: "partner" },
        { label: "Period", key: "period" },
        { label: "Amount", key: "amount", format: "inr" },
        { label: "Created by (maker)", key: "maker" },
        { label: "Created", key: "created", format: "date" },
      ],
      recordName: (r) => `${r.code} · ${r.partner}`,
      timeline: {
        label: "Settlement progress",
        steps: (r) => {
          const labels = ["Created", "Reviewed", "Released", "Paid"];
          if (r.status === "rejected") return steps(labels, 1, { failed: true, metas: { 1: "Rejected" } });
          if (r.status === "failed") return steps(labels, 3, { failed: true, metas: { 3: "Payout failed" } });
          if (r.status === "reversed") return steps(labels, 3, { failed: true, metas: { 3: "Reversed to wallet" } });
          const index = { pending_review: 1, approved: 2, released: 3, paid: 4 } as Partial<Record<StatusKey, number>>;
          return steps(labels, index[r.status] ?? 0);
        },
      },
      note: (r) =>
        r.status === "pending_review"
          ? `Maker: ${r.maker}. The checker who approves must be a different person.`
          : r.status === "approved"
            ? "Releasing debits the partner wallet and starts the payout."
            : null,
      actions: [
        { key: "approve", label: "Approve", from: ["pending_review"], to: "approved", variant: "primary", toast: (r) => `${r.code} approved. Written to audit log.` },
        {
          key: "reject", label: "Reject", from: ["pending_review"], to: "rejected", variant: "danger",
          confirm: destructive("Reject settlement", "Nothing is paid. The maker can create a corrected settlement.", "Reject settlement", "amount"),
          toast: (r) => `${r.code} rejected.`,
        },
        {
          key: "release", label: "Release payment", from: ["approved"], to: "released", variant: "gold",
          confirm: financial("Confirm financial action", "Release payment updates ledgers and cannot be undone.", "Confirm and release", "amount"),
          toast: (r) => `${r.code} released. Wallet debited and written to audit log.`,
        },
        { key: "paid", label: "Mark paid (UTR)", from: ["released"], to: "paid", variant: "primary", toast: (r) => `${r.code} marked paid.` },
        {
          key: "reverse", label: "Reverse to wallet", from: ["failed"], to: "reversed", variant: "gold",
          confirm: financial("Reverse settlement", "Credits the amount back to the partner wallet as a reversal entry.", "Confirm reversal", "amount"),
          toast: (r) => `${r.code} reversed. Wallet credited.`,
        },
      ],
      empty: { title: "No settlements", message: "Settlements are created for each partner and period." },
    },
    {
      key: "wallets",
      label: "Wallets",
      dataset: "wallets",
      entity: "wallet",
      searchPlaceholder: "Search partner",
      searchKeys: ["partner", "kind"],
      columns: [
        { key: "partner", header: "Partner", primary: true, sortable: true, sub: "kind" },
        { key: "balance", header: "Balance", format: "inr", sortable: true },
        { key: "held", header: "Held for settlement", format: "inr" },
        { key: "lastTxn", header: "Last entry", format: "datetime", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["active", "suspended"],
      details: [
        { label: "Partner type", key: "kind" },
        { label: "Balance", key: "balance", format: "inr" },
        { label: "Held for settlement", key: "held", format: "inr" },
        { label: "Last ledger entry", key: "lastTxn", format: "datetime" },
      ],
      recordName: (r) => String(r.partner),
      note: () => "The balance is the sum of the wallet ledger. Manual adjustments need a second approver.",
      readOnly: true,
      empty: { title: "No wallets", message: "Wallets are created when a partner is activated." },
    },
    {
      key: "payout-accounts",
      label: "Bank account changes",
      dataset: "payoutAccountChanges",
      entity: "bank account change",
      searchPlaceholder: "Search partner or bank details",
      searchKeys: ["partner", "requested", "requestedBy"],
      columns: [
        { key: "partner", header: "Partner", primary: true, sub: "kind" },
        { key: "requested", header: "New account" },
        { key: "requestedAt", header: "Requested", format: "datetime", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["pending", "approved", "rejected"],
      details: [
        { label: "Partner", key: "partner" },
        { label: "New account", key: "requested" },
        { label: "Account in use", key: "current" },
        { label: "Requested by", key: "requestedBy" },
        { label: "Requested", key: "requestedAt", format: "datetime" },
        { label: "Decided by", key: "decidedBy" },
        { label: "Decided", key: "decidedAt", format: "datetime" },
        { label: "Reason", key: "reason" },
        { label: "Payouts start", key: "activeFrom", format: "datetime" },
      ],
      recordName: (r) => `${r.partner} · ${r.requested}`,
      note: (r) =>
        r.status === "pending"
          ? "Four-eyes rule: the person who asked for the change can't decide it. After approval, payouts to the new account wait for a safety hold."
          : null,
      actions: [
        {
          key: "approve", label: "Approve account", from: ["pending"], to: "approved", variant: "gold",
          confirm: { kind: "financial", title: "Approve bank account", description: "Payouts will go to this account after the safety hold. Check the holder name and IFSC first.", confirmLabel: "Approve account" },
          toast: (r) => `Bank account for ${r.partner} approved. Payouts start after the hold.`,
        },
        {
          key: "reject", label: "Reject", from: ["pending"], to: "rejected", variant: "danger",
          confirm: withReason("destructive", "Reject bank account", "The account in use stays as it is.", "Reject account", "Why it is rejected"),
          toast: (r) => `Bank account change for ${r.partner} rejected.`,
        },
      ],
      empty: { title: "No bank account changes", message: "Requests to add or change a partner's bank account appear here for a second person to approve." },
    },
    commissionView,
    {
      key: "plan-lookup",
      label: "Plan lookup",
      dataset: "commissionPlans",
      entity: "plan-lookup",
      searchPlaceholder: "",
      searchKeys: [],
      columns: [],
      statuses: [],
      details: [],
      recordName: () => "",
      empty: { title: "", message: "" },
      custom: CommissionLookup,
    },
  ],
};

export const paymentsModule: ModuleSpec = {
  key: "payments",
  title: "Payments",
  description: "Online payments from Razorpay: what was captured, failed, refunded or flagged, refunds with their approvals, and the daily check against the gateway.",
  views: [
    {
      key: "payments",
      label: "Payments",
      dataset: "payments",
      entity: "payment",
      searchPlaceholder: "Payment, order or Razorpay ID · reference · customer ID",
      searchKeys: ["reference", "providerPaymentId", "providerOrderId", "customerId"],
      columns: [
        { key: "reference", header: "Payment", primary: true, sub: "purpose" },
        { key: "amount", header: "Amount", format: "inr2" },
        { key: "method", header: "Method", hideOnMobile: true },
        { key: "flagText", header: "Flags", hideOnMobile: true },
        { key: "created", header: "Started", format: "datetime", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["captured", "authorized", "created", "failed", "expired", "partially_refunded", "refunded"],
      details: [
        { label: "For", key: "purpose" },
        { label: "Method", key: "method" },
        { label: "Started", key: "created", format: "datetime" },
      ],
      recordName: (r) => String(r.reference),
      subtitle: (r) => `${r.purpose} payment`,
      filters: [{ key: "flagged", label: "Flagged only" }],
      dateRange: true,
      amountRange: true,
      noFooter: true,
      empty: { title: "No payments yet", message: "Payments appear when a customer pays online." },
      pageSize: 20,
    },
    {
      key: "refunds",
      label: "Refunds",
      dataset: "refunds",
      entity: "refund",
      searchPlaceholder: "Refund, payment or Razorpay refund ID · reason",
      searchKeys: ["code", "paymentId", "reason"],
      columns: [
        { key: "code", header: "Refund", primary: true, sub: "reason" },
        { key: "amount", header: "Amount", format: "inr2" },
        { key: "source", header: "Made by", hideOnMobile: true },
        { key: "created", header: "Requested", format: "datetime", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["awaiting_approval", "approved", "processing", "processed", "failed", "rejected"],
      details: [
        { label: "Amount", key: "amount", format: "inr2" },
        { label: "Reason", key: "reason" },
        { label: "Made by", key: "source" },
        { label: "Requested", key: "created", format: "datetime" },
      ],
      recordName: (r) => `${r.code} · ${r.reason}`,
      dateRange: true,
      amountRange: true,
      actions: [
        {
          key: "execute", label: "Execute refund", from: ["approved", "processing"], variant: "gold", requires: "payment.refund",
          confirm: financial("Send refund to Razorpay", "The money goes back to the customer and can't be recalled. If Razorpay did not answer before, this checks first and never refunds twice.", "Send refund", "amount"),
          toast: (r) => (r.status === "processed" ? `${r.code} refunded.` : `${r.code} sent to Razorpay. Check back for the result.`),
        },
      ],
      empty: { title: "No refunds", message: "Refunds appear when staff refund a payment or when one is made on the Razorpay dashboard." },
      pageSize: 20,
    },
    {
      key: "order-refunds",
      label: "Order refunds",
      dataset: "orderRefunds",
      entity: "order refund",
      searchPlaceholder: "Filter the order refunds on this page…",
      searchKeys: ["code", "orderId", "reason"],
      columns: [
        { key: "code", header: "Order refund", primary: true, sub: "reason" },
        { key: "amount", header: "Amount", format: "inr2" },
        { key: "attempts", header: "Tries", format: "count", hideOnMobile: true },
        { key: "created", header: "Requested", format: "datetime", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["requested", "processing", "awaiting_approval", "done", "failed"],
      details: [
        { label: "Amount", key: "amount", format: "inr2" },
        { label: "Why", key: "reason" },
        { label: "Order ID", key: "orderId" },
        { label: "Razorpay payment", key: "providerPaymentId" },
        { label: "Tries", key: "attempts", format: "count" },
        { label: "Problem", key: "problem" },
        { label: "Requested", key: "created", format: "datetime" },
        { label: "Finished", key: "processedAt", format: "datetime" },
      ],
      recordName: (r) => `${r.code} · ${r.reason}`,
      note: (r) => ORDER_REFUND_NEXT_STEP[r.status as OrderRefundStatus] ?? null,
      actions: [
        {
          key: "process", label: "Send now", from: ["requested", "processing", "awaiting_approval"], variant: "gold", requires: "payment.refund",
          confirm: financial("Send refund to Razorpay", "The money goes back to the customer and can't be recalled. Safe to repeat: nobody is refunded twice.", "Send refund", "amount"),
          toast: (r) => String(r.toast ?? `${r.code} processed.`),
        },
        {
          key: "approver", label: "Ask an approver", from: ["requested"], variant: "secondary", requires: "payment.refund",
          confirm: {
            kind: "financial", title: "Ask an approver", description: "Refunds at or above the threshold need a second person. They decide under Approvals; then press Send now.", confirmLabel: "Ask approver", amountKey: "amount",
            pick: { label: "Who approves this refund?", options: orderRefundApprovers },
          },
          toast: (r) => String(r.toast ?? `${r.code} sent for approval.`),
        },
        {
          key: "retry", label: "Retry", from: ["failed"], variant: "primary", requires: "payment.refund",
          confirm: financial("Retry order refund", "Puts the refund back in the queue and sends it again. Fix the cause shown first.", "Retry refund", "amount"),
          toast: (r) => String(r.toast ?? `${r.code} retried.`),
        },
      ],
      dateRange: false,
      empty: { title: "No order refunds", message: "A paid online order that is cancelled, or a payment that could not be honoured, appears here until its refund is done." },
      pageSize: 20,
    },
    {
      key: "reconciliation",
      label: "Reconciliation",
      dataset: "payments",
      entity: "report",
      searchPlaceholder: "",
      searchKeys: [],
      columns: [],
      statuses: [],
      details: [],
      recordName: () => "Reconciliation",
      custom: ReconciliationView,
      empty: { title: "No report", message: "" },
    },
  ],
};
