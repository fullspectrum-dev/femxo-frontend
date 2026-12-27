import type { TimelineStep } from "@/components/admin-ui";
import { formatDate } from "@/lib/format";
import type { RecordRow } from "../../data/records";
import type { ActionSpec, ModuleSpec, ViewSpec } from "../types";
import { destructive, steps } from "./shared";

// Dealers and sub-dealers: they share the KYC workflow.

const KYC_STEPS = ["Registration", "KYC review", "Approval", "Territory allocation"] as const;

function kycTimeline(row: RecordRow): TimelineStep[] {
  const joined = typeof row.joined === "string" ? formatDate(row.joined) : undefined;
  const metas = { 0: joined ?? "Done" };
  switch (row.status) {
    case "draft":
      return steps(KYC_STEPS, 0);
    case "submitted":
      return steps(KYC_STEPS, 1, { metas: { ...metas, 1: "Waiting for a reviewer" } });
    case "in_review":
      return steps(KYC_STEPS, 1, { metas });
    case "changes_requested":
      return steps(KYC_STEPS, 1, { metas: { ...metas, 1: "Changes requested from partner" } });
    case "rejected":
      return steps(KYC_STEPS, 2, { failed: true, metas: { ...metas, 2: "Rejected" } });
    case "approved":
      return steps(KYC_STEPS, 3, { metas });
    default:
      return steps(KYC_STEPS, 4, { metas });
  }
}

function kycActions(entity: "Dealer" | "Sub-dealer"): ActionSpec[] {
  return [
    { key: "review", label: "Start review", from: ["submitted"], to: "in_review", variant: "primary", toast: (r) => `KYC review started for ${r.name}.` },
    { key: "approve", label: "Approve", from: ["in_review"], to: "approved", variant: "primary", toast: () => `${entity} approved. Written to audit log.` },
    { key: "changes", label: "Request changes", from: ["in_review"], to: "changes_requested", variant: "secondary", toast: (r) => `Changes requested from ${r.name}.` },
    {
      key: "reject", label: "Reject", from: ["in_review", "submitted"], to: "rejected", variant: "danger",
      confirm: destructive(`Reject ${entity.toLowerCase()} application`, "The partner must start a new application. This is written to the audit log.", "Reject application"),
      toast: (r) => `${r.name} rejected. Written to audit log.`,
    },
    { key: "allocate", label: "Allocate territory", from: ["approved"], to: "active", variant: "primary", toast: (r) => `Territory allocated. ${r.name} is now active.` },
    {
      key: "suspend", label: "Suspend", from: ["active"], to: "suspended", variant: "danger",
      confirm: destructive(`Suspend ${entity.toLowerCase()}`, "Their sessions end immediately and new orders are blocked until reinstated.", "Suspend"),
      toast: (r) => `${r.name} suspended. Written to audit log.`,
    },
    { key: "reinstate", label: "Reinstate", from: ["suspended"], to: "active", variant: "secondary", toast: (r) => `${r.name} reinstated.` },
  ];
}

const dealersView: ViewSpec = {
  key: "dealers",
  label: "Dealers",
  dataset: "dealers",
  entity: "dealer",
  searchPlaceholder: "Search dealer, code or owner",
  searchKeys: ["name", "code", "owner", "district"],
  columns: [
    { key: "name", header: "Dealer", primary: true, sortable: true, sub: "code" },
    { key: "district", header: "District", sortable: true },
    { key: "owner", header: "Owner", hideOnMobile: true },
    { key: "wallet", header: "Wallet", format: "inr", sortable: true },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["active", "submitted", "in_review", "changes_requested", "approved", "suspended", "rejected"],
  details: [
    { label: "Code", key: "code" },
    { label: "Owner", key: "owner" },
    { label: "District", key: "district" },
    { label: "Mobile", key: "phone" },
    { label: "GSTIN", key: "gstin" },
    { label: "Wallet balance", key: "wallet", format: "inr" },
    { label: "Registered", key: "joined", format: "date" },
  ],
  recordName: (r) => `${r.code} · ${r.name}`,
  subtitle: (r) => `Dealer · ${r.district}`,
  timeline: { label: "Approval timeline", steps: kycTimeline },
  note: (r) => (r.status === "in_review" ? "Four-eyes rule: the approver must be different from the KYC reviewer." : null),
  actions: kycActions("Dealer"),
  empty: { title: "No dealers yet", message: "Add the first dealer to start the network." },
  pageSize: 8,
};

const subDealersView: ViewSpec = {
  key: "sub-dealers",
  label: "Sub-dealers",
  dataset: "subDealers",
  entity: "sub-dealer",
  searchPlaceholder: "Search sub-dealer, village or dealer",
  searchKeys: ["name", "code", "village", "parent", "district"],
  columns: [
    { key: "name", header: "Sub-dealer", primary: true, sortable: true, sub: "code" },
    { key: "parent", header: "Dealer", sortable: true },
    { key: "village", header: "Village / town" },
    { key: "district", header: "District", hideOnMobile: true },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["active", "submitted", "in_review", "changes_requested", "approved", "suspended", "rejected"],
  details: [
    { label: "Code", key: "code" },
    { label: "Parent dealer", key: "parent" },
    { label: "Village / town", key: "village" },
    { label: "District", key: "district" },
    { label: "Mobile", key: "phone" },
    { label: "Registered", key: "joined", format: "date" },
  ],
  recordName: (r) => `${r.code} · ${r.name}`,
  subtitle: (r) => `Sub-dealer · ${r.village}`,
  timeline: { label: "Approval timeline", steps: kycTimeline },
  note: () => "The sub-dealer's village must lie inside the parent dealer's territory.",
  actions: kycActions("Sub-dealer"),
  empty: { title: "No sub-dealers yet", message: "Sub-dealers appear here once dealers add them." },
};

const salesTerritoriesView: ViewSpec = {
  key: "sales-territories",
  label: "Sales territories",
  dataset: "salesTerritories",
  entity: "sales territory",
  searchPlaceholder: "Search by name or level",
  searchKeys: ["path", "level"],
  columns: [
    { key: "path", header: "Sales territory", primary: true, sub: "level" },
    { key: "districts", header: "Districts", format: "count" },
    { key: "updated", header: "Updated", format: "date", hideOnMobile: true },
  ],
  statuses: [],
  details: [
    { label: "Level", key: "level" },
    { label: "Inside", key: "parent" },
    { label: "Districts", key: "districts", format: "count" },
    { label: "Updated", key: "updated", format: "date" },
  ],
  recordName: (r) => String(r.path),
  note: () => "Sales territories only group districts for reporting; they don't change who can see or sell what.",
  actions: [
    {
      key: "delete", label: "Delete", from: ["active"], to: "archived", variant: "danger", requires: "territory.manage",
      confirm: destructive("Delete sales territory", "It is removed for good. One that still has territories inside it can't be deleted.", "Delete"),
      toast: (r) => `${r.name} deleted.`,
    },
  ],
  empty: { title: "No sales territories yet", message: "Group districts into zones or divisions for sales reporting." },
};

export const dealersModule: ModuleSpec = { key: "dealers", title: "Dealers", description: "District partners: KYC, approval, territory and wallet.", views: [dealersView, salesTerritoriesView] };

export const subDealersModule: ModuleSpec = { key: "sub-dealers", title: "Sub-Dealers", description: "Village partners under a dealer, with the same KYC checks.", views: [subDealersView] };
