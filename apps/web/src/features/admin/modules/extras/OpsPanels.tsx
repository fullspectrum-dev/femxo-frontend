"use client";

import { useEffect, useState } from "react";
import { Button, Checkbox, FormField, SelectInput, TextInput, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api } from "@/features/auth/services/staff-api";
import { formatDateTime } from "@/lib/format";
import { categoryNames } from "../../services/lookups";

/*
 * Three small whole-screen views:
 *  - MyNotifications: the signed-in person's opt-outs (GET/PUT /notifications/preferences). Transactional messages always go.
 *  - CommissionLookup: which plan version an order would use for a State, Dealer and category on a day (GET /commission/resolve).
 *  - DataChecks: the nightly checks, report only (GET /dashboard/reconciliation and GET /inventory/reconciliation/latest).
 */

const messageOf = (error: unknown, fallback = "Couldn't load. Try again.") => (error instanceof AuthApiError && error.message ? error.message : fallback);

const CHANNELS = [
  ["sms", "SMS"],
  ["whatsapp", "WhatsApp"],
  ["email", "Email"],
  ["push", "App notifications"],
] as const;

export function MyNotifications() {
  const toast = useToast();
  const [saved, setSaved] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .get<{ optedOut: string[] }>("/notifications/preferences")
      .then((res) => {
        if (!live) return;
        setSaved(res.optedOut);
        setPicked(res.optedOut);
      })
      .catch((error: unknown) => live && toast(messageOf(error), "error"));
    return () => {
      live = false;
    };
  }, [toast]);

  async function save() {
    setBusy(true);
    try {
      const res = await api.put<{ optedOut: string[] }>("/notifications/preferences", { optedOut: picked });
      setSaved(res.optedOut);
      toast("Your notification choices are saved.");
    } catch (error) {
      toast(messageOf(error, "Couldn't save. Nothing was changed."), "error");
    } finally {
      setBusy(false);
    }
  }

  const dirty = saved !== null && (picked.length !== saved.length || picked.some((c) => !saved.includes(c)));
  return (
    <section aria-label="My notifications" className="fx-card grid max-w-[520px] gap-3 p-4">
      <div>
        <h3 className="text-[15px] font-semibold">My notifications</h3>
        <p className="text-[12px] fx-muted">Untick a channel to stop non-urgent messages on it. Order, delivery and payment messages are always sent.</p>
      </div>
      {saved === null ? <p className="text-[13px] fx-muted">Loading…</p> : null}
      {saved !== null
        ? CHANNELS.map(([key, label]) => (
            <Checkbox key={key} checked={!picked.includes(key)} onChange={(on) => setPicked((l) => (on ? l.filter((c) => c !== key) : [...l, key]))}>
              {label}
            </Checkbox>
          ))
        : null}
      <div>
        <Button variant="primary" size="sm" disabled={busy || !dirty} onClick={() => void save()}>
          {busy ? "Saving…" : "Save"}
        </Button>
      </div>
    </section>
  );
}

type Resolved = {
  plan: { id: string; name: string } | null;
  version: { version: number; model: string; dealerRateBp: number | null; subDealerRateBp: number | null; poolRateBp: number | null; effectiveFrom: string | null } | null;
  fallback: boolean;
};
const pct = (bp: number | null | undefined) => (bp === null || bp === undefined ? "—" : `${bp / 100}%`);

export function CommissionLookup() {
  const [stateId, setStateId] = useState("state:10");
  const [dealerId, setDealerId] = useState("");
  const [category, setCategory] = useState("");
  const [day, setDay] = useState(() => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10));
  const [categories, setCategories] = useState<[string, string][]>([]);
  const [result, setResult] = useState<Resolved | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    categoryNames()
      .then((map) => live && setCategories([...map].sort(([, a], [, b]) => a.localeCompare(b))))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const valid = /^state:[A-Za-z0-9_-]{1,32}$/.test(stateId) && /^DLR-\d{1,12}$/i.test(dealerId.trim()) && /^\d{4}-\d{2}-\d{2}$/.test(day);
  async function look() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(
        await api.get<Resolved>("/commission/resolve", {
          stateId,
          dealerId: dealerId.trim().toUpperCase(),
          categoryId: category || undefined,
          at: new Date(`${day}T12:00:00+05:30`).toISOString(),
        })
      );
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Plan lookup" className="fx-card grid max-w-[560px] gap-3 p-4">
      <div>
        <h3 className="text-[15px] font-semibold">Which plan applies?</h3>
        <p className="text-[12px] fx-muted">The plan version an order would use for this State, Dealer and category on that day: the highest priority match wins.</p>
      </div>
      <FormField label="State ID" helper="As in the territory list, e.g. state:10 for Bihar.">
        {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} value={stateId} onChange={(e) => setStateId(e.target.value.trim())} />}
      </FormField>
      <FormField label="Dealer ID" helper="e.g. DLR-000012.">
        {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} value={dealerId} onChange={(e) => setDealerId(e.target.value)} />}
      </FormField>
      <FormField label="Category" helper="Optional.">
        {({ inputId, describedBy }) => (
          <SelectInput id={inputId} aria-describedby={describedBy} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Any category</option>
            {categories.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectInput>
        )}
      </FormField>
      <FormField label="Day (YYYY-MM-DD)">{({ inputId }) => <TextInput id={inputId} value={day} onChange={(e) => setDay(e.target.value)} />}</FormField>
      <div>
        <Button variant="primary" size="sm" disabled={busy || !valid} onClick={() => void look()}>
          {busy ? "Looking…" : "Look up"}
        </Button>
      </div>
      {error ? <p role="alert" className="text-[13px] text-[var(--fx-danger,#c0392b)]">{error}</p> : null}
      {result ? (
        <div role="status" className="grid gap-1 rounded-[12px] border border-[var(--fx-border)] p-3 text-[13px]">
          <p className="font-semibold">
            {result.plan?.name ?? "No plan"} {result.version ? `· v${result.version.version}` : ""} {result.fallback ? "(the global default)" : ""}
          </p>
          {result.version ? (
            <p className="fx-muted">
              {result.version.model === "pool" ? `Pool ${pct(result.version.poolRateBp)}` : `Dealer ${pct(result.version.dealerRateBp)} · Sub-dealer ${pct(result.version.subDealerRateBp)}`}
              {result.version.effectiveFrom ? ` · from ${result.version.effectiveFrom.slice(0, 10)}` : ""}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

type DashRun = { runId: string; businessDates: string[]; bucketsChecked: number; mismatchTotal: number; corrected: number; consistencyBreaks: number; startedAt: string; finishedAt: string | null };
type StockRun = { startedAt: string; finishedAt: string | null; keysChecked: number; ledgerRowsRead: number; mismatchCount: number; truncated: boolean } | null;

export function DataChecks() {
  const [dash, setDash] = useState<DashRun[] | null | "denied">(null);
  const [stock, setStock] = useState<StockRun | undefined | "denied">(undefined);

  useEffect(() => {
    let live = true;
    api
      .get<{ items: DashRun[] }>("/dashboard/reconciliation", { limit: 10 })
      .then((res) => live && setDash(res.items))
      .catch(() => live && setDash("denied"));
    api
      .get<{ run: StockRun }>("/inventory/reconciliation/latest")
      .then((res) => live && setStock(res.run))
      .catch(() => live && setStock("denied"));
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="grid max-w-[720px] gap-4">
      <section aria-label="Stock check" className="fx-card grid gap-2 p-4">
        <h3 className="text-[15px] font-semibold">Stock check (latest)</h3>
        <p className="text-[12px] fx-muted">Every balance compared with the sum of its ledger rows. Report only: nothing is corrected.</p>
        {stock === undefined ? <p className="text-[13px] fx-muted">Loading…</p> : null}
        {stock === "denied" ? <p className="text-[13px] fx-muted">You can&rsquo;t see the stock check, or it couldn&rsquo;t be loaded.</p> : null}
        {stock === null ? <p className="text-[13px] fx-muted">It hasn&rsquo;t run yet.</p> : null}
        {stock && stock !== "denied" ? (
          <p className="text-[13px]">
            {stock.mismatchCount === 0 ? "All balances match the ledger." : `${stock.mismatchCount} balance(s) differ from the ledger.`} {stock.keysChecked} balances, {stock.ledgerRowsRead} ledger rows ·{" "}
            {formatDateTime(stock.startedAt)}
            {stock.truncated ? " · stopped early" : ""}
          </p>
        ) : null}
      </section>
      <section aria-label="Dashboard checks" className="fx-card grid gap-2 p-4">
        <h3 className="text-[15px] font-semibold">Dashboard checks (recent nights)</h3>
        <p className="text-[12px] fx-muted">The dashboard&rsquo;s figures rebuilt from the source records and compared; differences are corrected and counted.</p>
        {dash === null ? <p className="text-[13px] fx-muted">Loading…</p> : null}
        {dash === "denied" ? <p className="text-[13px] fx-muted">You can&rsquo;t see these checks, or they couldn&rsquo;t be loaded.</p> : null}
        {Array.isArray(dash) && dash.length === 0 ? <p className="text-[13px] fx-muted">None has run yet.</p> : null}
        {Array.isArray(dash)
          ? dash.map((run) => (
              <p key={run.runId} className="text-[13px]">
                {formatDateTime(run.startedAt)} · {run.businessDates[0]} to {run.businessDates[run.businessDates.length - 1]} · {run.bucketsChecked} checked ·{" "}
                {run.mismatchTotal === 0 ? "no differences" : `${run.mismatchTotal} differences, ${run.corrected} corrected`}
                {run.consistencyBreaks ? ` · ${run.consistencyBreaks} consistency breaks` : ""}
              </p>
            ))
          : null}
      </section>
    </div>
  );
}
