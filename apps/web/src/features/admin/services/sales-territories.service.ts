import dynamic from "next/dynamic";
import { api } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../data/records";
import type { CreateSpec, EditSpec } from "../modules/types";
import { dayOf } from "./shared";
import type { LiveService } from "./types";

// Drawer panels and whole-screen views load when shown, not with every module page.
const SalesLocations = dynamic(() => import("../modules/extras/SalesLocations").then((m) => m.SalesLocations));

/*
 * Sales territories against femxo-backend (/sales-territories): the company's own grouping of government districts
 * (zone › division › area, named as the company likes). They are listed whole; deleting one removes it for good.
 */

interface ApiSalesTerritory {
  id: string;
  name: string;
  level: string;
  parentId: string | null;
  locationIds: string[];
  createdAt: string;
  updatedAt: string;
}

const NO_PARENT = "None (top level)";

async function all(): Promise<ApiSalesTerritory[]> {
  return (await api.get<{ salesTerritories: ApiSalesTerritory[] }>("/sales-territories")).salesTerritories;
}

function rows(list: ApiSalesTerritory[]): RecordRow[] {
  const byId = new Map(list.map((t) => [t.id, t]));
  const path = (t: ApiSalesTerritory, seen = new Set<string>()): string => {
    const parent = t.parentId ? byId.get(t.parentId) : undefined;
    return parent && !seen.has(parent.id) ? `${path(parent, seen.add(t.id))} › ${t.name}` : t.name;
  };
  return list.map((t) => ({
    id: t.id,
    name: t.name,
    path: path(t),
    level: t.level,
    parent: t.parentId ? (byId.get(t.parentId)?.name ?? "—") : "Top level",
    parentId: t.parentId,
    districts: t.locationIds.length,
    locationList: t.locationIds.join(","),
    updated: dayOf(t.updatedAt),
    status: "active",
  }));
}

const parentOptions = async (exceptId?: string) => {
  const list = rows(await all());
  const self = list.find((r) => r.id === exceptId);
  // A territory can't go under itself or one of its own children.
  return [NO_PARENT, ...list.filter((r) => r.id !== exceptId && !(self && String(r.path).startsWith(`${self.path} › `))).map((r) => String(r.path))];
};
const parentIdOf = async (label: unknown) => (String(label ?? NO_PARENT) === NO_PARENT ? null : (rows(await all()).find((r) => r.path === label)?.id ?? null));

const fields = [
  { name: "name", label: "Name", kind: "text", required: true, placeholder: "Patna Division" },
  { name: "level", label: "Level", kind: "text", required: true, placeholder: "Division", helper: "Your own word for this tier: Zone, Division, Area…" },
  { name: "parent", label: "Inside", kind: "select", required: true, options: [] },
] as const;

const create: CreateSpec = {
  label: "Add sales territory",
  title: "Add sales territory",
  description: "A group of districts for sales reporting. Pick its districts after saving, in the record's panel.",
  fields,
  status: "active",
  toRow: (v) => v,
  toast: (v) => `${v.name} added. Open it to choose its districts.`,
  prepare: async () => ({ parent: await parentOptions() }),
};

const edit: EditSpec = {
  label: "Edit",
  title: "Edit sales territory",
  description: "Rename it, change its level, or move it under another territory.",
  fields,
  load: async (row) => {
    const list = rows(await all());
    const self = list.find((r) => r.id === row.id) ?? row;
    const parent = self.parentId ? list.find((r) => r.id === self.parentId) : undefined;
    return { values: { name: String(self.name), level: String(self.level), parent: parent ? String(parent.path) : NO_PARENT }, images: [], options: { parent: await parentOptions(row.id) } };
  },
  toast: (v) => `${v.name} saved.`,
};

export const salesTerritoriesService: LiveService = {
  canCreate: true,
  createSpec: create,
  editSpec: edit,
  actions: ["delete"],
  searchPlaceholder: "Search by name or level",
  viewPatch: { extra: SalesLocations },
  async list({ q }) {
    const needle = q?.trim().toLowerCase();
    const items = rows(await all())
      .filter((r) => !needle || [r.path, r.level].some((v) => String(v).toLowerCase().includes(needle)))
      .sort((a, b) => String(a.path).localeCompare(String(b.path)));
    return { items, nextCursor: null, total: items.length };
  },
  async create(values) {
    const res = await api.post<{ salesTerritory: ApiSalesTerritory }>("/sales-territories", {
      name: String(values.name).trim(),
      level: String(values.level).trim(),
      parentId: await parentIdOf(values.parent),
    });
    return rows([res.salesTerritory])[0]!;
  },
  async update(row, values) {
    const res = await api.patch<{ salesTerritory: ApiSalesTerritory }>(`/sales-territories/${encodeURIComponent(row.id)}`, {
      name: String(values.name).trim(),
      level: String(values.level).trim(),
      parentId: await parentIdOf(values.parent),
    });
    return rows(await all()).find((r) => r.id === res.salesTerritory.id) ?? row;
  },
  async transition(row) {
    await api.delete(`/sales-territories/${encodeURIComponent(row.id)}`);
    return { ...row, status: "archived" };
  },
};
