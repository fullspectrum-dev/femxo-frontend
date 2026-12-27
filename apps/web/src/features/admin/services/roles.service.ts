import dynamic from "next/dynamic";
import { api } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../data/records";
import type { EditSpec } from "../modules/types";
import type { LiveService } from "./types";

// Drawer panels and whole-screen views load when shown, not with every module page.
const RolePermissions = dynamic(() => import("../modules/extras/RolePermissions").then((m) => m.RolePermissions));

interface ApiRole {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

// The API has no role status or user count: roles are listed whole (bounded) and deleted outright.
const toRow = (r: ApiRole): RecordRow => ({
  id: r.id,
  name: r.name,
  kind: "Custom",
  users: null,
  permissions: r.permissions.length,
  scope: r.description || "—",
  description: r.description,
  /** The role's permission names, comma-joined (rows hold flat values); the Permissions panel reads it. */
  permissionList: r.permissions.join(","),
  status: "active",
});

const roleEdit: EditSpec = {
  label: "Edit",
  title: "Edit role",
  description: "Rename the role or change what it is for. Permissions are ticked in the panel below.",
  fields: [
    { name: "name", label: "Role name", kind: "text", required: true },
    { name: "description", label: "Description", kind: "textarea" },
  ],
  load: async (row) => ({ values: { name: String(row.name), description: String(row.description ?? "") }, images: [] }),
  toast: (v) => `Role "${v.name}" saved. Written to audit log.`,
};

export const rolesService: LiveService = {
  canCreate: true,
  actions: ["archive"],
  searchPlaceholder: "Search roles by name",
  editSpec: roleEdit,
  viewPatch: { extra: RolePermissions },
  async update(row, values) {
    const name = String(values.name ?? "").trim();
    const description = String(values.description ?? "").trim();
    const patch = { ...(name !== row.name ? { name } : {}), ...(description !== String(row.description ?? "") ? { description } : {}) };
    if (!Object.keys(patch).length) return row;
    return toRow((await api.patch<{ role: ApiRole }>(`/access/roles/${row.id}`, patch)).role);
  },
  // The API has no archive state for roles: this removes the role for good.
  actionOverrides: {
    archive: {
      label: "Delete role",
      confirm: {
        title: "Delete role",
        description: "This permanently deletes the role. A role that is still assigned to users can't be deleted.",
        confirmLabel: "Delete role",
      },
      toast: (r) => `Role "${r.name}" deleted.`,
    },
  },
  async list({ q, status }) {
    const res = await api.get<{ roles: ApiRole[] }>("/access/roles");
    const needle = q?.trim().toLowerCase();
    const items = res.roles
      .map(toRow)
      .filter((row) => (!status || row.status === status) && (!needle || String(row.name).toLowerCase().includes(needle)));
    return { items, nextCursor: null, total: items.length };
  },
  async create(values) {
    const res = await api.post<{ role: ApiRole }>("/access/roles", {
      name: String(values.name),
      description: String(values.description ?? values.scope ?? ""),
      permissions: [],
    });
    return toRow(res.role);
  },
  async transition(row) {
    await api.delete(`/access/roles/${row.id}`);
    return { ...row, status: "archived" };
  },
};
