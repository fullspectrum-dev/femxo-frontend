import dynamic from "next/dynamic";
import type { ModuleSpec } from "../types";
import { destructive, withReason } from "./shared";

// Loaded when shown, not with every module page.
const QrScan = dynamic(() => import("../extras/QrScan").then((m) => m.QrScan));

// Customers, Prime membership and product reviews.

export const customersModule: ModuleSpec = {
  key: "customers",
  title: "Customers",
  description: "End customers. Phone numbers are masked unless your role can view personal data.",
  views: [
    {
      key: "customers",
      label: "Customers",
      dataset: "customers",
      entity: "customer",
      searchPlaceholder: "Search name or district",
      searchKeys: ["name", "district", "prime"],
      columns: [
        { key: "name", header: "Customer", primary: true, sortable: true },
        { key: "phone", header: "Mobile (masked)" },
        { key: "district", header: "District", sortable: true },
        { key: "prime", header: "Prime" },
        { key: "orders", header: "Orders", format: "count", sortable: true, hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["active", "blocked"],
      details: [
        { label: "Mobile (masked)", key: "phone" },
        { label: "District", key: "district" },
        { label: "Prime", key: "prime" },
        { label: "Orders", key: "orders", format: "count" },
        { label: "Customer since", key: "joined", format: "date" },
      ],
      recordName: (r) => String(r.name),
      actions: [
        {
          key: "block", label: "Block customer", from: ["active"], to: "blocked", variant: "danger",
          confirm: destructive("Block customer", "They can't sign in or order until unblocked.", "Block customer"),
          toast: (r) => `${r.name} blocked.`,
        },
        { key: "unblock", label: "Unblock", from: ["blocked"], to: "active", variant: "secondary", toast: (r) => `${r.name} unblocked.` },
      ],
      empty: { title: "No customers yet", message: "Customers appear when they sign up in the customer app." },
    },
    {
      key: "coupons",
      label: "Coupons",
      dataset: "coupons",
      entity: "coupon",
      searchPlaceholder: "Search by code",
      searchKeys: ["code", "value", "source"],
      columns: [
        { key: "code", header: "Code", primary: true, sub: "value" },
        { key: "validUntil", header: "Valid until", format: "date" },
        { key: "used", header: "Used" },
        { key: "audience", header: "Who", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["draft", "active", "paused", "expired"],
      details: [
        { label: "Discount", key: "value" },
        { label: "Most it takes off", key: "cap", format: "inr" },
        { label: "Smallest order", key: "minOrder", format: "inr" },
        { label: "Valid from", key: "validFrom", format: "date" },
        { label: "Valid until", key: "validUntil", format: "date" },
        { label: "Used", key: "used" },
        { label: "Uses per customer", key: "perCustomer", format: "count" },
        { label: "Who can use it", key: "audience" },
        { label: "Source", key: "source" },
        { label: "Created", key: "created", format: "date" },
      ],
      recordName: (r) => String(r.code),
      subtitle: (r) => String(r.value),
      note: () => "A coupon's terms can't be edited. For a different offer, pause this one and create a new coupon.",
      actions: [
        { key: "activate", label: "Activate", from: ["draft", "paused"], to: "active", variant: "primary", requires: "coupon.manage", toast: (r) => `${r.code} is live: customers can use it at checkout.` },
        {
          key: "pause", label: "Pause", from: ["active"], to: "paused", variant: "danger", requires: "coupon.manage",
          confirm: destructive("Pause coupon", "Customers can no longer use it. Orders that already used it keep their discount.", "Pause"),
          toast: (r) => `${r.code} paused.`,
        },
      ],
      empty: { title: "No coupons yet", message: "Create a coupon, then activate it to let customers use it at checkout." },
    },
  ],
};

export const primeModule: ModuleSpec = {
  key: "prime",
  title: "Prime Membership",
  description: "Customer membership plans and subscriptions.",
  views: [
    {
      key: "subscriptions",
      label: "Subscriptions",
      dataset: "primeSubscriptions",
      entity: "subscription",
      searchPlaceholder: "Search customer or plan",
      searchKeys: ["customer", "plan", "district"],
      columns: [
        { key: "customer", header: "Customer", primary: true, sortable: true },
        { key: "plan", header: "Plan", sortable: true },
        { key: "district", header: "District", hideOnMobile: true },
        { key: "end", header: "Ends", format: "date", sortable: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["active", "expiring", "pending", "expired", "cancelled"],
      details: [
        { label: "Plan", key: "plan" },
        { label: "District", key: "district" },
        { label: "Started", key: "start", format: "date" },
        { label: "Ends", key: "end", format: "date" },
      ],
      recordName: (r) => `${r.customer} · ${r.plan}`,
      actions: [
        {
          key: "cancel", label: "Cancel membership", from: ["active", "expiring"], to: "cancelled", variant: "danger",
          confirm: destructive("Cancel membership", "Prime benefits stop now. Refunds are a separate finance action.", "Cancel membership"),
          toast: (r) => `Membership for ${r.customer} cancelled.`,
        },
      ],
      empty: { title: "No subscriptions", message: "Customers subscribe from the customer app." },
    },
    {
      key: "plans",
      label: "Plans",
      dataset: "primePlans",
      entity: "plan",
      searchPlaceholder: "Search plans",
      searchKeys: ["name"],
      columns: [
        { key: "name", header: "Plan", primary: true },
        { key: "price", header: "Price", format: "inr", sortable: true },
        { key: "duration", header: "Days", format: "count" },
        { key: "members", header: "Members", format: "count", sortable: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["active", "archived"],
      details: [
        { label: "Price", key: "price", format: "inr" },
        { label: "Duration (days)", key: "duration", format: "count" },
        { label: "Members", key: "members", format: "count" },
      ],
      recordName: (r) => String(r.name),
      actions: [
        {
          key: "archive", label: "Archive plan", from: ["active"], to: "archived", variant: "danger",
          confirm: destructive("Archive plan", "No new subscriptions. Current members keep it until it ends.", "Archive plan"),
          toast: (r) => `${r.name} archived.`,
        },
      ],
      empty: { title: "No plans", message: "Create a plan customers can subscribe to." },
    },
    {
      key: "card-check",
      label: "Card check",
      dataset: "primeSubscriptions",
      entity: "card",
      searchPlaceholder: "",
      searchKeys: [],
      columns: [],
      statuses: [],
      details: [],
      recordName: () => "",
      empty: { title: "", message: "" },
      custom: QrScan,
    },
  ],
};

export const reviewsModule: ModuleSpec = {
  key: "reviews",
  title: "Reviews",
  description: "Customer reviews wait here until you publish them; the list opens on Pending. A rejected review is hidden from the storefront.",
  views: [
    {
      key: "reviews",
      label: "Moderation queue",
      dataset: "reviews",
      entity: "review",
      searchPlaceholder: "Filter the reviews on this page…",
      searchKeys: ["summary", "author", "body"],
      columns: [
        { key: "summary", header: "Review", primary: true, sub: "author" },
        { key: "stars", header: "Rating" },
        { key: "created", header: "Written", format: "datetime", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["pending", "published", "rejected"],
      details: [
        { label: "Rating", key: "stars" },
        { label: "Title", key: "title" },
        { label: "Review", key: "body" },
        { label: "Written by", key: "author" },
        { label: "Product ID", key: "productId" },
        { label: "Customer ID", key: "customerId" },
        { label: "Written", key: "created", format: "datetime" },
        { label: "Moderated", key: "moderatedAt", format: "datetime" },
        { label: "Reason", key: "reason" },
      ],
      recordName: (r) => String(r.summary),
      subtitle: (r) => `${r.stars}`,
      actions: [
        { key: "publish", label: "Publish", from: ["pending", "rejected"], to: "published", variant: "primary", requires: "review.moderate", toast: () => "Review published. It now shows on the storefront." },
        {
          key: "reject", label: "Reject", from: ["pending", "published"], to: "rejected", variant: "danger", requires: "review.moderate",
          confirm: withReason("destructive", "Reject review", "It is hidden from the storefront and no longer counts in the product's rating.", "Reject review", "Why it is rejected"),
          toast: () => "Review rejected and hidden.",
        },
      ],
      empty: { title: "No reviews here", message: "New reviews from customers who received the product wait in Pending." },
      pageSize: 10,
    },
  ],
};
