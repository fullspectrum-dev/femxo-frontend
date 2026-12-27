import type { TimelineStep } from "@/components/admin-ui";
import type { ActionSpec } from "../types";

/** Steps before `current` are done, `current` is in progress, the rest upcoming. */
export function steps(labels: readonly string[], current: number, opts: { failed?: boolean; metas?: Record<number, string> } = {}): TimelineStep[] {
  return labels.map((label, index) => ({
    label,
    state: index < current ? "done" : index === current ? (opts.failed ? "failed" : "current") : "upcoming",
    meta: opts.metas?.[index],
  }));
}

export const destructive = (title: string, description: string, confirmLabel: string, amountKey?: string) =>
  ({ kind: "destructive", title, description, confirmLabel, amountKey }) as const;
export const financial = (title: string, description: string, confirmLabel: string, amountKey: string) =>
  ({ kind: "financial", title, description, confirmLabel, amountKey }) as const;

export const archiveActions = (entity: string, effect: string): ActionSpec[] => [
  {
    key: "archive", label: "Archive", from: ["active"], to: "archived", variant: "danger",
    confirm: destructive(`Archive ${entity}`, effect, "Archive"),
    toast: (r) => `${r.name} archived.`,
  },
  { key: "restore", label: "Restore", from: ["archived"], to: "active", variant: "secondary", toast: (r) => `${r.name} restored.` },
];

/** A confirm that also asks for a written reason (kept in the audit log). */
export const withReason = (kind: "destructive" | "financial", title: string, description: string, confirmLabel: string, label: string, amountKey?: string) =>
  ({ kind, title, description, confirmLabel, amountKey, reason: { label, min: 3 } }) as const;
