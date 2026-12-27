"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Checkbox, TextInput, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../../data/records";
import { districtChoices } from "../../services/partners.service";

/*
 * The districts a sales territory groups (PATCH /sales-territories/:id { locationIds }). The current set comes with the
 * row, so what is ticked is what it has; saving replaces the whole set.
 */

const messageOf = (error: unknown) =>
  error instanceof AuthApiError && error.message ? `${error.message.replace(/\.$/, "")}. Nothing was changed.` : "Couldn't save. Nothing was changed.";

export function SalesLocations({ row, onChanged }: { row: RecordRow; onChanged: () => void }) {
  const toast = useToast();
  const saved = String(row.locationList ?? "");
  const current = useMemo(() => saved.split(",").filter(Boolean), [saved]);
  const [options, setOptions] = useState<{ id: string; label: string }[] | null>(null);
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
    districtChoices()
      .then((map) => live && setOptions([...map].map(([label, id]) => ({ id, label }))))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const shown = (options ?? []).filter((o) => !filter.trim() || o.label.toLowerCase().includes(filter.trim().toLowerCase()));
  const dirty = picked.length !== current.length || picked.some((id) => !current.includes(id));

  async function save() {
    setBusy(true);
    try {
      await api.patch(`/sales-territories/${encodeURIComponent(row.id)}`, { locationIds: picked });
      toast(`${row.name}: ${picked.length} district${picked.length === 1 ? "" : "s"} saved.`);
      onChanged();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Districts" className="grid gap-3">
      <div>
        <h3 className="text-[15px] font-semibold">Districts</h3>
        <p className="text-[12px] fx-muted">The government districts this sales territory covers. Reports and dashboards roll up by it.</p>
      </div>
      {failed ? <p className="text-[13px] fx-muted">Couldn&rsquo;t load the districts.</p> : null}
      {!options && !failed ? <p className="text-[13px] fx-muted">Loading…</p> : null}
      {options ? (
        <>
          {options.length > 8 ? <TextInput aria-label="Filter districts" placeholder="Filter…" value={filter} onChange={(e) => setFilter(e.target.value)} /> : null}
          <div className="grid max-h-[260px] gap-2 overflow-y-auto">
            {shown.map((o) => (
              <Checkbox key={o.id} checked={picked.includes(o.id)} onChange={(on) => setPicked((l) => (on ? [...l, o.id] : l.filter((id) => id !== o.id)))}>
                {o.label}
              </Checkbox>
            ))}
            {!shown.length ? <p className="text-[13px] fx-muted">Nothing to choose.</p> : null}
          </div>
          <div>
            <Button variant="primary" size="sm" disabled={busy || !dirty} onClick={() => void save()}>
              {busy ? "Saving…" : `Save districts (${picked.length})`}
            </Button>
          </div>
        </>
      ) : null}
    </section>
  );
}
