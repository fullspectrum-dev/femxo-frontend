"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Checkbox, TextInput, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../../data/records";

/*
 * A role's permissions (GET /access/permissions for the catalogue, PATCH /access/roles/:id to save). The role's current
 * permissions come with the row, so what is ticked is what the role has; saving replaces the whole set.
 */

type Permission = { name: string; description: string };

const messageOf = (error: unknown) =>
  error instanceof AuthApiError && error.message ? `${error.message.replace(/\.$/, "")}. Nothing was changed.` : "Couldn't save. Nothing was changed.";

export function RolePermissions({ row, onChanged }: { row: RecordRow; onChanged: () => void }) {
  const toast = useToast();
  const saved = String(row.permissionList ?? "");
  const current = useMemo(() => saved.split(",").filter(Boolean), [saved]);
  const [all, setAll] = useState<Permission[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<string[]>(current);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);

  // The row was saved or reloaded: start again from what it has now (state adjusted while rendering, not in an effect).
  const [seen, setSeen] = useState(saved);
  if (seen !== saved) {
    setSeen(saved);
    setPicked(current);
  }
  useEffect(() => {
    let live = true;
    api
      .get<{ permissions: Permission[] }>("/access/permissions")
      .then((res) => live && setAll(res.permissions))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const groups = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    const byModule = new Map<string, Permission[]>();
    for (const p of all ?? []) {
      if (needle && !`${p.name} ${p.description}`.toLowerCase().includes(needle)) continue;
      const group = p.name.split(".")[0]!;
      byModule.set(group, [...(byModule.get(group) ?? []), p]);
    }
    return [...byModule].sort(([a], [b]) => a.localeCompare(b));
  }, [all, filter]);

  const dirty = picked.length !== current.length || picked.some((p) => !current.includes(p));

  async function save() {
    setBusy(true);
    try {
      await api.patch(`/access/roles/${row.id}`, { permissions: picked });
      toast(`${row.name}: ${picked.length} permission${picked.length === 1 ? "" : "s"} saved. Written to audit log.`);
      onChanged();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Permissions" className="grid gap-3">
      <div>
        <h3 className="text-[15px] font-semibold">Permissions</h3>
        <p className="text-[12px] fx-muted">Tick what this role may do. You can only grant permissions you hold yourself.</p>
      </div>
      {failed ? <p className="text-[13px] fx-muted">Couldn&rsquo;t load the permission list.</p> : null}
      {!all && !failed ? <p className="text-[13px] fx-muted">Loading…</p> : null}
      {all ? (
        <>
          <TextInput aria-label="Filter permissions" placeholder="Filter permissions…" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <div className="grid max-h-[360px] gap-3 overflow-y-auto">
            {groups.map(([group, list]) => (
              <div key={group} className="grid gap-1.5">
                <p className="text-[12px] font-semibold uppercase tracking-wide fx-muted">{group.replace(/_/g, " ")}</p>
                {list.map((p) => (
                  <Checkbox key={p.name} checked={picked.includes(p.name)} onChange={(on) => setPicked((l) => (on ? [...l, p.name] : l.filter((n) => n !== p.name)))}>
                    <span className="font-mono text-[12px]">{p.name}</span> <span className="text-[12px] fx-muted">— {p.description}</span>
                  </Checkbox>
                ))}
              </div>
            ))}
            {!groups.length ? <p className="text-[13px] fx-muted">No permission matches.</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" size="sm" disabled={busy || !dirty} onClick={() => void save()}>
              {busy ? "Saving…" : `Save permissions (${picked.length})`}
            </Button>
            {dirty ? (
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => setPicked(current)}>
                Undo changes
              </Button>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
