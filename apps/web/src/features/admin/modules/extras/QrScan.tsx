"use client";

import { useState } from "react";
import { Button, FormField, TextInput, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api } from "@/features/auth/services/staff-api";
import { formatDate } from "@/lib/format";

/*
 * The Prime card check at the counter (POST /membership/qr-cards/validate) and taking a card out of use
 * (POST /membership/qr-cards/:cardNo/revoke). A scanner types the QR's text into the box like a keyboard, then Enter.
 * The answer shows only the member's initial and tier: enough to serve them, nothing more.
 */

type Result = { valid: true; member: { initial: string; tier: string; validUntil: string } } | { valid: false; reason: string };

const REASONS: Record<string, string> = {
  INVALID: "Not a Femxo card, or the code was changed.",
  ROTATED: "An old code: the member has made a new one. Ask them to open the card again.",
  REVOKED: "This card was taken out of use.",
  EXPIRED: "The Prime membership has ended.",
};

const messageOf = (error: unknown) => (error instanceof AuthApiError && error.message ? error.message : "Couldn't check the card. Try again.");

export function QrScan() {
  const toast = useToast();
  const [payload, setPayload] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [cardNo, setCardNo] = useState("");
  const [reason, setReason] = useState("");
  const [revoking, setRevoking] = useState(false);

  async function check() {
    const text = payload.trim();
    if (!text) return;
    setBusy(true);
    try {
      setResult(await api.post<Result>("/membership/qr-cards/validate", { payload: text }));
    } catch (error) {
      setResult(null);
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
      setPayload("");
    }
  }

  async function revoke() {
    setRevoking(true);
    try {
      await api.post(`/membership/qr-cards/${encodeURIComponent(cardNo.trim().toUpperCase())}/revoke`, { reason: reason.trim() });
      toast(`Card ${cardNo.trim().toUpperCase()} taken out of use. Written to audit log.`);
      setCardNo("");
      setReason("");
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setRevoking(false);
    }
  }

  return (
    <div className="grid max-w-[560px] gap-6">
      <section aria-label="Check a Prime card" className="fx-card grid gap-3 p-4">
        <div>
          <h3 className="text-[15px] font-semibold">Check a Prime card</h3>
          <p className="text-[12px] fx-muted">Scan the member&rsquo;s QR code into the box (or paste its text), then press Enter.</p>
        </div>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void check();
          }}
        >
          <TextInput aria-label="Card code" autoFocus autoComplete="off" maxLength={100} placeholder="FXQ1.…" value={payload} onChange={(e) => setPayload(e.target.value)} className="min-w-[240px] flex-1" />
          <Button type="submit" variant="primary" size="sm" disabled={busy || !payload.trim()}>
            {busy ? "Checking…" : "Check"}
          </Button>
        </form>
        {result ? (
          <div role="status" className={`rounded-[12px] border p-3 ${result.valid ? "border-[var(--fx-success,#1f8f4e)]" : "border-[var(--fx-danger,#c0392b)]"}`}>
            {result.valid ? (
              <>
                <p className="text-[15px] font-semibold">Valid Prime member · {result.member.initial}</p>
                <p className="text-[13px] fx-muted">Tier {result.member.tier} · valid until {formatDate(result.member.validUntil)}</p>
              </>
            ) : (
              <>
                <p className="text-[15px] font-semibold">Not valid</p>
                <p className="text-[13px] fx-muted">{REASONS[result.reason] ?? result.reason}</p>
              </>
            )}
          </div>
        ) : null}
      </section>

      <section aria-label="Take a card out of use" className="fx-card grid gap-3 p-4">
        <div>
          <h3 className="text-[15px] font-semibold">Take a card out of use</h3>
          <p className="text-[12px] fx-muted">For a lost or misused card. The member can still open a new code from their app.</p>
        </div>
        <FormField label="Card number" helper="As printed under the QR, e.g. FXC-AB23CD45.">
          {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} value={cardNo} maxLength={20} onChange={(e) => setCardNo(e.target.value)} disabled={revoking} />}
        </FormField>
        <FormField label="Reason" helper="3 to 200 characters. Kept in the audit log.">
          {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} disabled={revoking} />}
        </FormField>
        <div>
          <Button variant="danger" size="sm" disabled={revoking || !/^FXC-[A-Z2-9]{8}$/i.test(cardNo.trim()) || reason.trim().length < 3} onClick={() => void revoke()}>
            {revoking ? "Revoking…" : "Revoke card"}
          </Button>
        </div>
      </section>
    </div>
  );
}
