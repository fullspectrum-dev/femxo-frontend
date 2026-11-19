"use client";

import { useState } from "react";
import { Button, FormField, SelectInput, TextInput, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api, idempotencyKey } from "@/lib/api";
import type { RecordRow } from "../../data/records";

/*
 * Movements on one stock balance (one warehouse, pack and batch): damage, write-off, quarantine and release, disposal,
 * returns, count corrections. They go to POST /inventory/<move> with the balance's own warehouse, variant and batch, so a batch-tracked
 * product always names the right batch. Receipts, sales-free stock-outs and count corrections are on the Ledger tab.
 */

type Move = { path: string; label: string; bucket: "available" | "quarantine" | "any"; help: string; signed?: boolean };

const MOVES: readonly Move[] = [
  { path: "adjustments", label: "Count correction", bucket: "any", signed: true, help: "What a count found against this balance: positive for extra units, negative for a shortage.", },
  { path: "damage", label: "Damage", bucket: "available", help: "Removes damaged units from sale." },
  { path: "write-off", label: "Write-off", bucket: "available", help: "Lost, spoiled or expired units leave the shelf." },
  { path: "quarantine", label: "Set aside (quarantine)", bucket: "available", help: "Still counted, never sold or transferred." },
  { path: "returns/out", label: "Return to supplier", bucket: "available", help: "Units sent back to the supplier." },
  { path: "returns/in", label: "Customer return in", bucket: "any", help: "Returned units go back on sale." },
  { path: "quarantine/release", label: "Release from quarantine", bucket: "quarantine", help: "Puts set-aside units back on sale." },
  { path: "disposal", label: "Dispose", bucket: "quarantine", help: "Removes quarantined units for good." },
];

const messageOf = (error: unknown) =>
  error instanceof AuthApiError && error.message ? `${error.message.replace(/\.$/, "")}. Nothing was changed.` : "Couldn't save. Nothing was changed.";

export function StockMove({ row, onChanged }: { row: RecordRow; onChanged: () => void }) {
  const toast = useToast();
  const bucket = row.bucketKey === "quarantine" ? "quarantine" : "available";
  const moves = MOVES.filter((m) => m.bucket === "any" || m.bucket === bucket);
  const [path, setPath] = useState(moves[0]!.path);
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const move = moves.find((m) => m.path === path) ?? moves[0]!;
  const qty = Number(quantity);
  const valid = Number.isInteger(qty) && (move.signed ? qty !== 0 : qty > 0) && reason.trim().length >= 3;

  async function save() {
    setBusy(true);
    try {
      await api.post(
        `/inventory/${move.path}`,
        {
          warehouseId: row.warehouseId,
          variantId: row.variantId,
          ...(row.batchId ? { batchId: row.batchId } : {}),
          // A count correction names the bucket it counted; the other moves imply theirs.
          ...(move.signed ? { bucket } : {}),
          quantity: qty,
          reason: reason.trim(),
          ...(reference.trim() ? { reference: reference.trim() } : {}),
        },
        { "Idempotency-Key": idempotencyKey() }
      );
      toast(`${move.label}: ${qty} unit${qty === 1 ? "" : "s"} of ${row.product}. Posted to the stock ledger.`);
      setQuantity("");
      setReason("");
      setReference("");
      onChanged();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Move stock" className="grid gap-3">
      <div>
        <h3 className="text-[15px] font-semibold">Move stock</h3>
        <p className="text-[12px] fx-muted">Acts on this exact balance (warehouse, pack and batch). Every move is a new ledger row.</p>
      </div>
      <FormField label="What happened" helper={move.help}>
        {({ inputId, describedBy }) => (
          <SelectInput id={inputId} aria-describedby={describedBy} value={path} onChange={(e) => setPath(e.target.value)} disabled={busy}>
            {moves.map((m) => (
              <option key={m.path} value={m.path}>
                {m.label}
              </option>
            ))}
          </SelectInput>
        )}
      </FormField>
      <FormField label={move.signed ? "Difference (negative for a shortage)" : "Units"} helper={`On hand in this balance: ${row.qty}.`}>
        {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} type="number" min={move.signed ? undefined : 1} inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} disabled={busy} />}
      </FormField>
      <FormField label="Reason" helper="3 to 200 characters. Kept in the ledger and the audit log.">
        {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} />}
      </FormField>
      <FormField label="Reference" helper="Optional: a note number, return slip or supplier document.">
        {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} disabled={busy} />}
      </FormField>
      <div>
        <Button variant="primary" size="sm" disabled={busy || !valid} onClick={() => void save()}>
          {busy ? "Posting…" : `Post ${move.label.toLowerCase()}`}
        </Button>
      </div>
    </section>
  );
}
