"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Badge, Button, FormField, TextInput, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api, idempotencyKey } from "@/lib/api";
import type { RecordRow } from "../../data/records";
import { formatDateTime } from "../../format";
import { sha256Base64 } from "../../services/products.service";
import { DealerHistory } from "./DealerExtras";

/*
 * KYC and bank details in the dealer / sub-dealer drawer. KYC: GET/PUT /dealer/kyc/:ownerType/:ownerId and the Aadhaar card
 * upload (presigned PUT to the private bucket, then confirm). Bank: the finance payout account (maker-checker + hold), so the
 * account number goes to the API once and only IFSC + last four digits come back.
 */

type OwnerType = "dealer" | "sub_dealer";
interface Kyc {
  panMasked: string | null;
  aadhaarLast4: string | null;
  gstin: string | null;
  aadhaarCard: { contentType: string; size: number; uploadedAt: string } | null;
  missing: string[];
}
interface Account {
  ifsc: string;
  last4: string;
  holderName: string;
  activeFrom?: string | null;
}

const MISSING_LABEL: Record<string, string> = { pan: "PAN", aadhaar: "Aadhaar number", gstin: "GSTIN", aadhaarCard: "Aadhaar card copy" };
const CARD_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const CARD_MAX = 5 * 1024 * 1024;
const messageOf = (error: unknown, fallback: string) => (error instanceof AuthApiError && error.message ? error.message : error instanceof Error && error.message ? error.message : fallback);

export const PAN_RULE = { regex: /^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/, message: "PAN looks like ABCDE1234F." };
export const AADHAAR_RULE = { regex: /^[2-9]\d{3}\s?\d{4}\s?\d{4}$/, message: "Enter the 12-digit Aadhaar number." };
export const GSTIN_RULE = { regex: /^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z]$/, message: "GSTIN is 15 characters, like 10ABCDE1234F1Z5." };

/** Saves PAN / Aadhaar / GSTIN (blank fields are left as they are). Used by the create forms and the drawer. */
export function saveKyc(ownerType: OwnerType, ownerId: string, values: { pan?: string; aadhaar?: string; gstin?: string }) {
  const body = Object.fromEntries(Object.entries(values).filter(([, v]) => v && v.trim()).map(([k, v]) => [k, v!.trim()]));
  return api.put<{ kyc: Kyc }>(`/dealer/kyc/${ownerType}/${ownerId}`, body);
}

export const CARD_ACCEPT = CARD_TYPES.join(",");

/** Why an Aadhaar card file can't be used, or null. */
export const cardProblem = (file: File) =>
  !CARD_TYPES.includes(file.type) ? "Upload a JPEG, PNG or PDF." : file.size > CARD_MAX ? "The file must be 5 MB or smaller." : file.size === 0 ? "The file is empty." : null;

/** Upload slot → PUT straight to the private bucket → confirm. Used by the create forms and the drawer. */
export async function uploadAadhaarCard(ownerType: OwnerType, ownerId: string, file: File): Promise<Kyc> {
  const problem = cardProblem(file);
  if (problem) throw new Error(problem);
  const base = `/dealer/kyc/${ownerType}/${ownerId}/aadhaar-card`;
  const slot = await api.post<{ key: string; upload: { url: string; headers: Record<string, string> } }>(`${base}/upload-url`, {
    contentType: file.type,
    size: file.size,
    sha256Base64: await sha256Base64(file),
  });
  const put = await fetch(slot.upload.url, { method: "PUT", headers: slot.upload.headers, body: file }).catch(() => {
    throw new Error("The browser couldn't reach document storage.");
  });
  if (!put.ok) throw new Error(`Document storage refused the file (${put.status}).`);
  return (await api.post<{ kyc: Kyc }>(base, { key: slot.key })).kyc;
}

function KycPanel({ ownerType, ownerId }: { ownerType: OwnerType; ownerId: string }) {
  const toast = useToast();
  const [kyc, setKyc] = useState<Kyc | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ pan: "", aadhaar: "", gstin: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .get<{ kyc: Kyc }>(`/dealer/kyc/${ownerType}/${ownerId}`)
      .then((res) => live && setKyc(res.kyc))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [ownerType, ownerId]);

  async function save(event: FormEvent) {
    event.preventDefault();
    for (const [key, rule] of [["pan", PAN_RULE], ["aadhaar", AADHAAR_RULE], ["gstin", GSTIN_RULE]] as const) {
      if (form[key].trim() && !rule.regex.test(form[key].trim())) return toast(rule.message, "error");
    }
    if (!form.pan.trim() && !form.aadhaar.trim() && !form.gstin.trim()) return toast("Fill at least one field.", "error");
    setBusy(true);
    try {
      setKyc((await saveKyc(ownerType, ownerId, form)).kyc);
      setForm({ pan: "", aadhaar: "", gstin: "" });
      setEditing(false);
      toast("KYC saved. Written to audit log.");
    } catch (error) {
      toast(messageOf(error, "Couldn't save the KYC."), "error");
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      setKyc(await uploadAadhaarCard(ownerType, ownerId, file));
      toast("Aadhaar card uploaded.");
    } catch (error) {
      toast(messageOf(error, "Couldn't upload the Aadhaar card."), "error");
    } finally {
      setBusy(false);
    }
  }

  async function viewCard() {
    try {
      const { url } = await api.get<{ url: string }>(`/dealer/kyc/${ownerType}/${ownerId}/aadhaar-card`);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast(messageOf(error, "Couldn't open the Aadhaar card."), "error");
    }
  }

  if (failed) return <p className="text-[13px] fx-muted">Couldn&rsquo;t load the KYC.</p>;
  if (!kyc) return <p className="text-[13px] fx-muted">Loading KYC…</p>;

  return (
    <div className="grid gap-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-2">
        {kyc.missing.length ? <Badge tone="warning">KYC incomplete</Badge> : <Badge tone="success">KYC complete</Badge>}
        {kyc.missing.length ? <span className="fx-muted">Missing: {kyc.missing.map((m) => MISSING_LABEL[m] ?? m).join(", ")}</span> : null}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="fx-muted">PAN</dt>
        <dd>{kyc.panMasked ?? "—"}</dd>
        <dt className="fx-muted">Aadhaar</dt>
        <dd>{kyc.aadhaarLast4 ? `XXXX XXXX ${kyc.aadhaarLast4}` : "—"}</dd>
        <dt className="fx-muted">GSTIN</dt>
        <dd className="break-all">{kyc.gstin ?? "—"}</dd>
        <dt className="fx-muted">Aadhaar card</dt>
        <dd>{kyc.aadhaarCard ? `Uploaded ${formatDateTime(kyc.aadhaarCard.uploadedAt)}` : "Not uploaded"}</dd>
      </dl>
      <div className="flex flex-wrap gap-2">
        <label className="fx-btn fx-btn--secondary cursor-pointer">
          {kyc.aadhaarCard ? "Replace Aadhaar card" : "Upload Aadhaar card"}
          <input type="file" accept={CARD_ACCEPT} className="sr-only" disabled={busy} onChange={(e) => void upload(e.target.files?.[0])} />
        </label>
        {kyc.aadhaarCard ? (
          <Button variant="secondary" onClick={() => void viewCard()} disabled={busy}>
            View card
          </Button>
        ) : null}
        <Button variant="secondary" onClick={() => setEditing((v) => !v)} disabled={busy}>
          {editing ? "Cancel" : "Edit PAN / Aadhaar / GSTIN"}
        </Button>
      </div>
      {editing ? (
        <form className="grid gap-3" onSubmit={(e) => void save(e)}>
          <p className="fx-muted">Only the fields you fill are changed. The full PAN and Aadhaar number are never stored.</p>
          {(
            [
              ["pan", "PAN", "ABCDE1234F"],
              ["aadhaar", "Aadhaar number", "12-digit number"],
              ["gstin", "GSTIN", "10ABCDE1234F1Z5"],
            ] as const
          ).map(([key, label, placeholder]) => (
            <FormField key={key} label={label}>
              {({ inputId, describedBy }) => (
                <TextInput
                  id={inputId}
                  aria-describedby={describedBy}
                  autoComplete="off"
                  placeholder={placeholder}
                  inputMode={key === "aadhaar" ? "numeric" : undefined}
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: key === "aadhaar" ? e.target.value : e.target.value.toUpperCase() }))}
                />
              )}
            </FormField>
          ))}
          <div>
            <Button type="submit" variant="primary" disabled={busy}>
              Save KYC
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function BankPanel({ ownerType, ownerId }: { ownerType: OwnerType; ownerId: string }) {
  const toast = useToast();
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ holderName: "", accountNumber: "", confirm: "", ifsc: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .get<{ account: Account }>(`/finance/payout-accounts/${ownerType}/${ownerId}`)
      .then((res) => live && setAccount(res.account))
      .catch(() => live && setAccount(null));
    return () => {
      live = false;
    };
  }, [ownerType, ownerId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const accountNumber = form.accountNumber.replace(/\s/g, "");
    if (!form.holderName.trim()) return toast("Enter the account holder's name.", "error");
    if (!/^\d{9,18}$/.test(accountNumber)) return toast("Account number is 9 to 18 digits.", "error");
    if (accountNumber !== form.confirm.replace(/\s/g, "")) return toast("The two account numbers don't match.", "error");
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc)) return toast("IFSC looks like SBIN0001234.", "error");
    setBusy(true);
    try {
      await api.post("/finance/payout-accounts", { ownerType, ownerId, holderName: form.holderName.trim(), accountNumber, ifsc: form.ifsc }, { "Idempotency-Key": idempotencyKey() });
      setForm({ holderName: "", accountNumber: "", confirm: "", ifsc: "" });
      setOpen(false);
      toast("Bank account sent for approval. Payouts start after approval and the safety hold.");
    } catch (error) {
      toast(messageOf(error, "Couldn't send the bank account."), "error");
    } finally {
      setBusy(false);
    }
  }

  if (account === undefined) return <p className="text-[13px] fx-muted">Loading bank details…</p>;

  return (
    <div className="grid gap-3 text-[13px]">
      {account ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="fx-muted">Holder</dt>
          <dd>{account.holderName}</dd>
          <dt className="fx-muted">Account</dt>
          <dd>XXXX {account.last4}</dd>
          <dt className="fx-muted">IFSC</dt>
          <dd>{account.ifsc}</dd>
          {account.activeFrom ? (
            <>
              <dt className="fx-muted">Payouts from</dt>
              <dd>{formatDateTime(account.activeFrom)}</dd>
            </>
          ) : null}
        </dl>
      ) : (
        <p className="fx-muted">No approved bank account yet.</p>
      )}
      <div>
        <Button variant="secondary" onClick={() => setOpen((v) => !v)} disabled={busy}>
          {open ? "Cancel" : account ? "Change bank account" : "Add bank account"}
        </Button>
      </div>
      {open ? (
        <form className="grid gap-3" onSubmit={(e) => void submit(e)}>
          <p className="fx-muted">Another person approves the account, and payouts wait for a safety hold. Only the last four digits are kept.</p>
          {(
            [
              ["holderName", "Account holder name", "As printed in the passbook", "text"],
              ["accountNumber", "Account number", "9 to 18 digits", "numeric"],
              ["confirm", "Confirm account number", "Type it again", "numeric"],
              ["ifsc", "IFSC", "SBIN0001234", "text"],
            ] as const
          ).map(([key, label, placeholder, mode]) => (
            <FormField key={key} label={label} required>
              {({ inputId, describedBy }) => (
                <TextInput
                  id={inputId}
                  aria-describedby={describedBy}
                  autoComplete="off"
                  placeholder={placeholder}
                  inputMode={mode === "numeric" ? "numeric" : undefined}
                  value={form[key]}
                  onPaste={key === "confirm" ? (e) => e.preventDefault() : undefined}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: key === "ifsc" ? e.target.value.toUpperCase() : e.target.value }))}
                />
              )}
            </FormField>
          ))}
          <div>
            <Button type="submit" variant="primary" disabled={busy}>
              Send for approval
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

function PartnerKyc({ ownerType, row }: { ownerType: OwnerType; row: RecordRow }) {
  const ownerId = String(row.code);
  return (
    <>
      <section aria-label="KYC">
        <h3 className="mb-3 text-[15px] font-semibold">KYC</h3>
        <KycPanel ownerType={ownerType} ownerId={ownerId} />
      </section>
      <section aria-label="Bank details">
        <h3 className="mb-3 text-[15px] font-semibold">Bank details</h3>
        <BankPanel ownerType={ownerType} ownerId={ownerId} />
      </section>
    </>
  );
}

/** Dealer drawer: KYC, bank, then the application history that was there before. */
export function DealerDetailsExtra(props: { row: RecordRow; onChanged: () => void }) {
  return (
    <div className="grid gap-6">
      <PartnerKyc ownerType="dealer" row={props.row} />
      <DealerHistory {...props} />
    </div>
  );
}

export function SubDealerDetailsExtra({ row }: { row: RecordRow; onChanged: () => void }) {
  return (
    <div className="grid gap-6">
      <PartnerKyc ownerType="sub_dealer" row={row} />
    </div>
  );
}
