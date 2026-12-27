import type { ModuleSpec } from "../types";
import { destructive } from "./shared";

// Staff logins, roles and the security log.

export const usersModule: ModuleSpec = {
  key: "users",
  title: "User Management",
  description: "Internal staff and partner logins. Roles decide what they can do; territories decide where.",
  views: [
    {
      key: "users",
      label: "Users",
      dataset: "users",
      entity: "user",
      searchPlaceholder: "Search name, email or role",
      searchKeys: ["name", "email", "role", "scope"],
      columns: [
        { key: "name", header: "Name", primary: true, sortable: true, sub: "email" },
        { key: "role", header: "Role", sortable: true },
        { key: "scope", header: "Territory" },
        { key: "lastLogin", header: "Last login", format: "datetime", sortable: true, hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["active", "disabled"],
      details: [
        { label: "Email", key: "email" },
        { label: "Role", key: "role" },
        { label: "Territory", key: "scope" },
        { label: "Last login", key: "lastLogin", format: "datetime" },
      ],
      recordName: (r) => String(r.name),
      subtitle: (r) => String(r.role),
      actions: [
        {
          key: "disable", label: "Disable user", from: ["active"], to: "disabled", variant: "danger",
          confirm: destructive("Disable user", "All their sessions end immediately. They can't sign in until re-enabled.", "Disable user"),
          toast: (r) => `${r.name} disabled. Sessions revoked.`,
        },
        { key: "enable", label: "Enable user", from: ["disabled"], to: "active", variant: "secondary", toast: (r) => `${r.name} enabled.` },
        { key: "reset", label: "Reset password", from: ["active"], variant: "secondary", toast: (r) => `Temporary password sent to ${r.name}.` },
      ],
      empty: { title: "No users yet", message: "Add the first team member." },
    },
  ],
};

export const rolesModule: ModuleSpec = {
  key: "roles",
  title: "Roles & Permissions",
  description: "Roles are sets of permissions named module.action. Custom roles like Finance Admin are built here.",
  views: [
    {
      key: "roles",
      label: "Roles",
      dataset: "roles",
      entity: "role",
      searchPlaceholder: "Search roles",
      searchKeys: ["name", "scope", "kind"],
      columns: [
        { key: "name", header: "Role", primary: true, sortable: true },
        { key: "kind", header: "Type" },
        { key: "users", header: "Users", format: "count", sortable: true },
        { key: "permissions", header: "Permissions", format: "count", sortable: true },
        { key: "scope", header: "Typical scope", hideOnMobile: true },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["active", "archived"],
      details: [
        { label: "Type", key: "kind" },
        { label: "Users", key: "users", format: "count" },
        { label: "Permissions", key: "permissions", format: "count" },
        { label: "Typical scope", key: "scope" },
      ],
      recordName: (r) => String(r.name),
      note: () => "You can only grant permissions you hold yourself. Adding a sensitive permission needs a second approver.",
      create: {
        label: "Create role",
        title: "Create role",
        description: "Start empty, then add permissions. Sensitive permissions need a second approver.",
        fields: [
          { name: "name", label: "Role name", kind: "text", required: true, placeholder: "Finance Admin" },
          { name: "scope", label: "Typical scope", kind: "select", required: true, options: ["State", "District", "Warehouse", "Assigned area"] },
          { name: "description", label: "Description", kind: "textarea", placeholder: "What this role is for" },
        ],
        status: "active",
        toRow: (v) => ({ name: v.name!, kind: "Custom", users: 0, permissions: 0, scope: v.scope! }),
        toast: (v) => `Role "${v.name}" created. Written to audit log.`,
      },
      actions: [
        {
          key: "archive", label: "Archive role", from: ["active"], to: "archived", variant: "danger",
          confirm: destructive("Archive role", "Users keep their other roles. This role can no longer be assigned.", "Archive role"),
          toast: (r) => `Role "${r.name}" archived.`,
        },
      ],
      empty: { title: "No roles yet", message: "Create a role to group permissions." },
    },
  ],
};

export const securityModule: ModuleSpec = {
  key: "security",
  title: "Security & Audit Logs",
  description: "Append-only records. Nothing here can be edited or deleted.",
  views: [
    {
      key: "events",
      label: "Security events",
      dataset: "securityEvents",
      entity: "event",
      searchPlaceholder: "Search events or actors",
      searchKeys: ["event", "actor", "ip"],
      columns: [
        { key: "event", header: "Event", primary: true },
        { key: "actor", header: "Actor", sortable: true },
        { key: "ip", header: "IP (masked)" },
        { key: "at", header: "Time", format: "datetime", sortable: true },
        { key: "status", header: "Outcome", format: "status" },
      ],
      statuses: ["blocked", "logged"],
      details: [
        { label: "Actor", key: "actor" },
        { label: "IP (masked)", key: "ip" },
        { label: "Time", key: "at", format: "datetime" },
      ],
      recordName: (r) => String(r.event),
      readOnly: true,
      empty: { title: "No security events", message: "Blocked logins, role changes and revoked sessions appear here." },
    },
    {
      key: "audit",
      label: "Audit log",
      dataset: "auditLog",
      entity: "audit entry",
      searchPlaceholder: "Search action, actor or record",
      searchKeys: ["action", "actor", "entity"],
      columns: [
        { key: "action", header: "Action", primary: true },
        { key: "entity", header: "Record" },
        { key: "actor", header: "Actor", sortable: true },
        { key: "at", header: "Time", format: "datetime", sortable: true },
      ],
      statuses: [],
      details: [
        { label: "Record", key: "entity" },
        { label: "Actor", key: "actor" },
        { label: "Time", key: "at", format: "datetime" },
      ],
      recordName: (r) => String(r.action),
      readOnly: true,
      empty: { title: "No audit entries", message: "Every change made in the panel is recorded here." },
    },
  ],
};
