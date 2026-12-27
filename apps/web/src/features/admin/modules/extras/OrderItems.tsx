"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, FormField, SelectInput, TextInput, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api, once, postOnce, withOutcome } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../../data/records";
import { variantInfo, variantTitle } from "../../services/lookups";
import { usePanel } from "@/features/panel/PanelContext";
import { OrderPaymentInfo } from "./OrderExtras";

/*
 * What the order drawer does item by item (/delivery/orders/:id/items/:itemId): confirm delivered units, cancel units
 * not yet delivered, request a return of delivered ones; and issue the order's GST tax invoice (POST /billing/invoices).
 * Each needs its own permission; a refused call says so in a toast.
 */

type Units = { ordered: number; delivered: number; undelivered: number; cancelled: number; returned: number; requested: number };
type Line = {
  id: string;
  variantId: string;
  quantity: number;
  title: string;
  units: Units | null;
  commissionRecordId: string | null;
  commissionStatus: string | null;
  commissionHold: boolean;
};
type CodSummary = { payablePaise: number; collectedPaise: number; outstandingPaise: number; status: string };
const inr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
type Shipping = { name: string; phone: string | null; line1: string; line2: string | null; landmark: string | null; pincode: string; territoryPath: string[] };

const ACTIONS = {
  deliver: { label: "Confirm delivered", reason: false, max: (u: Units) => u.undelivered },
  cancel: { label: "Cancel units", reason: true, max: (u: Units) => u.undelivered },
  returns: { label: "Request return", reason: true, max: (u: Units) => u.delivered - u.returned - u.requested },
} as const;
type ActionKey = keyof typeof ACTIONS;

const messageOf = (error: unknown) =>
  withOutcome(error instanceof AuthApiError && error.message ? error.message : "Couldn't save", error);

function ItemAction({ orderId, line, onDone }: { orderId: string; line: Line; onDone: () => void }) {
  const toast = useToast();
  const [action, setAction] = useState<ActionKey>("deliver");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const spec = ACTIONS[action];
  const max = line.units ? spec.max(line.units) : 0;
  const qty = Number(quantity);
  const valid = Number.isInteger(qty) && qty >= 1 && qty <= max && (!spec.reason || reason.trim().length >= 3);

  async function run() {
    setBusy(true);
    try {
      await postOnce(
        `/delivery/orders/${orderId}/items/${line.id}/${action}`,
        { quantity: qty, ...(spec.reason ? { reason: reason.trim() } : {}) }
      );
      toast(`${spec.label}: ${qty} of ${line.title}.`);
      setQuantity("");
      setReason("");
      onDone();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <SelectInput aria-label={`Action for ${line.title}`} value={action} onChange={(e) => setAction(e.target.value as ActionKey)} disabled={busy} className="max-w-[190px]">
        {(Object.keys(ACTIONS) as ActionKey[]).map((key) => (
          <option key={key} value={key}>
            {ACTIONS[key].label}
          </option>
        ))}
      </SelectInput>
      <TextInput aria-label="Units" type="number" min={1} max={max} placeholder={`1–${max}`} value={quantity} onChange={(e) => setQuantity(e.target.value)} disabled={busy || max < 1} className="w-[90px]" />
      {spec.reason ? <TextInput aria-label="Reason" placeholder="Reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} className="min-w-[160px] flex-1" /> : null}
      <Button variant="secondary" size="sm" disabled={busy || !valid} onClick={() => void run()}>
        {busy ? "Saving…" : "Apply"}
      </Button>
    </div>
  );
}

/** Super Admin only (POST /settlement/records/:id/hold|release): a held commission is skipped by settlement until released. */
function CommissionHold({ line, onDone }: { line: Line; onDone: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  if (!line.commissionRecordId || line.commissionStatus === "settled" || line.commissionStatus === "void") return null;
  const verb = line.commissionHold ? "release" : "hold";
  async function run() {
    setBusy(true);
    try {
      await api.post(`/settlement/records/${line.commissionRecordId}/${verb}`, { reason: reason.trim() });
      toast(line.commissionHold ? `Commission on ${line.title} released: it settles in the next run.` : `Commission on ${line.title} held: settlement skips it.`);
      setReason("");
      onDone();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-end gap-2">
      <span className="text-[12px] fx-muted">Commission {line.commissionStatus ?? ""}{line.commissionHold ? " · on hold" : ""}</span>
      <TextInput aria-label="Reason" placeholder="Reason (audit log)" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} className="min-w-[160px] flex-1" />
      <Button variant={line.commissionHold ? "secondary" : "danger"} size="sm" disabled={busy || reason.trim().length < 3} onClick={() => void run()}>
        {line.commissionHold ? "Release commission" : "Hold commission"}
      </Button>
    </div>
  );
}

/**
 * What a COD order still owes (GET /cod/orders/:id/payments), recording an online payment the gateway has confirmed
 * (POST /cod/orders/:id/online-payments), and opening its recovery task (POST /cod/orders/:id/task). Hidden for orders it doesn't apply to.
 */
function CodPayments({ orderId, onDone }: { orderId: string; onDone: () => void }) {
  const toast = useToast();
  const [summary, setSummary] = useState<CodSummary | null>(null);
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setSummary(await api.get<CodSummary>(`/cod/orders/${orderId}/payments`).catch(() => null));
  }, [orderId]);
  useEffect(() => {
    // load() only sets state once the request has answered.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  if (!summary) return null;
  const paise = Math.round(Number(amount) * 100);
  const valid = Number.isInteger(paise) && paise > 0 && paise <= summary.outstandingPaise && reference.trim().length > 0;

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await work();
      toast(done);
      setAmount("");
      setReference("");
      await load();
      onDone();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Cash on delivery" className="grid gap-2 rounded-[14px] border border-[var(--fx-border)] p-3">
      <p className="text-[14px] font-semibold">Cash on delivery</p>
      <p className="text-[12px] fx-muted">
        Payable {inr(summary.payablePaise)} · collected {inr(summary.collectedPaise)} · outstanding {inr(summary.outstandingPaise)}
      </p>
      {summary.outstandingPaise > 0 ? (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <TextInput aria-label="Amount paid online (₹)" inputMode="decimal" placeholder="Amount ₹" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={busy} className="w-[120px]" />
            <TextInput aria-label="Gateway reference" placeholder="Gateway payment reference" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} disabled={busy} className="min-w-[180px] flex-1" />
            <Button
              variant="secondary"
              size="sm"
              disabled={busy || !valid}
              onClick={() =>
                void run(
                  () =>
                    once(`online-payment ${orderId} ${paise} ${reference.trim()}`, (collectionKey) =>
                      api.post(`/cod/orders/${orderId}/online-payments`, { amountPaise: paise, reference: reference.trim(), collectionKey })
                    ),
                  `Online payment of ${inr(paise)} recorded.`
                )
              }
            >
              Record online payment
            </Button>
          </div>
          <p className="text-[12px] fx-muted">Only for a payment the gateway has confirmed. It can never be more than what is outstanding.</p>
          <div>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => void run(() => api.post(`/cod/orders/${orderId}/task`, {}), "Recovery task opened. It is under COD recovery.")}>
              Open recovery task
            </Button>
          </div>
        </>
      ) : null}
    </section>
  );
}

function IssueInvoice({ orderId, shipping, onDone }: { orderId: string; shipping: Shipping | null; onDone: () => void }) {
  const toast = useToast();
  const stateCode = shipping?.territoryPath.find((id) => id.startsWith("state:"))?.slice(6).padStart(2, "0") ?? "";
  const [buyer, setBuyer] = useState({
    name: shipping?.name ?? "",
    address: [shipping?.line1, shipping?.line2, shipping?.landmark].filter(Boolean).join(", "),
    city: "",
    pincode: shipping?.pincode ?? "",
    stateCode,
    gstin: "",
    phone: shipping?.phone ?? "",
  });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof buyer) => (e: { target: { value: string } }) => setBuyer((b) => ({ ...b, [key]: e.target.value }));
  const valid = buyer.name.trim() && buyer.address.trim() && buyer.city.trim() && /^[1-9]\d{5}$/.test(buyer.pincode) && /^\d{2}$/.test(buyer.stateCode) && (!buyer.gstin || buyer.gstin.trim().length === 15);

  async function issue() {
    setBusy(true);
    try {
      await postOnce(
        "/billing/invoices",
        {
          orderId,
          buyer: {
            name: buyer.name.trim(),
            address: buyer.address.trim(),
            city: buyer.city.trim(),
            pincode: buyer.pincode,
            stateCode: buyer.stateCode,
            gstin: buyer.gstin.trim() ? buyer.gstin.trim().toUpperCase() : null,
            phone: /^[6-9]\d{9}$/.test(buyer.phone) ? buyer.phone : null,
          },
        }
      );
      toast("Tax invoice issued. It is under Billing & Invoices.");
      setOpen(false);
      onDone();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Issue tax invoice
      </Button>
    );
  }
  const field = (key: keyof typeof buyer, label: string, helper?: string) => (
    <FormField label={label} helper={helper}>
      {({ inputId, describedBy }) => <TextInput id={inputId} aria-describedby={describedBy} value={buyer[key]} onChange={set(key)} disabled={busy} />}
    </FormField>
  );
  return (
    <div className="grid gap-2 rounded-[14px] border border-[var(--fx-border)] p-3">
      <p className="text-[14px] font-semibold">Issue tax invoice</p>
      <p className="text-[12px] fx-muted">Totals come from the order (cancelled units are not invoiced). A GSTIN makes it a B2B invoice.</p>
      {field("name", "Buyer name")}
      {field("address", "Address")}
      {field("city", "City")}
      {field("pincode", "Pincode")}
      {field("stateCode", "State code (GST)", "Two digits, e.g. 10 for Bihar.")}
      {field("gstin", "GSTIN", "Optional: 15 characters.")}
      {field("phone", "Phone", "Optional.")}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" size="sm" disabled={busy || !valid} onClick={() => void issue()}>
          {busy ? "Issuing…" : "Issue invoice"}
        </Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function OrderItems({ row, onChanged }: { row: RecordRow; onChanged: () => void }) {
  const { access } = usePanel();
  const isSuperAdmin = access?.isSuperAdmin === true;
  const [lines, setLines] = useState<Line[] | null>(null);
  const [shipping, setShipping] = useState<Shipping | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const [detail, variants] = await Promise.all([
        api.get<{
          order: { shipping: Shipping | null };
          items: { id: string; variantId: string; quantity: number; commissionRecordId?: string | null; commissionStatus?: string | null; commissionHold?: boolean }[];
        }>(`/orders/${row.id}`),
        variantInfo().catch(() => new Map()),
      ]);
      setShipping(detail.order.shipping);
      const withUnits = await Promise.all(
        detail.items.map(async (item) => {
          const units = await api
            .get<{ units: Units }>(`/delivery/orders/${row.id}/items/${item.id}`)
            .then((r) => r.units)
            .catch(() => null);
          return {
            id: item.id,
            variantId: item.variantId,
            quantity: item.quantity,
            title: variantTitle(variants.get(item.variantId)),
            units,
            commissionRecordId: item.commissionRecordId ?? null,
            commissionStatus: item.commissionStatus ?? null,
            commissionHold: item.commissionHold === true,
          };
        })
      );
      setLines(withUnits);
    } catch {
      setFailed(true);
    }
  }, [row.id]);

  useEffect(() => {
    // load() only sets state once the requests have answered.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const done = () => {
    void load();
    onChanged();
  };

  return (
    <div className="grid gap-5">
      <OrderPaymentInfo row={row} onChanged={onChanged} />
      <section aria-label="Items" className="grid gap-3">
        <h3 className="text-[15px] font-semibold">Items</h3>
        {failed ? <p className="text-[13px] fx-muted">Couldn&rsquo;t load the items.</p> : null}
        {!lines && !failed ? <p className="text-[13px] fx-muted">Loading…</p> : null}
        {lines?.map((line) => (
          <div key={line.id} className="grid gap-2 rounded-[12px] border border-[var(--fx-border)] p-3">
            <p className="text-[14px] font-medium">{line.title}</p>
            <p className="text-[12px] fx-muted">
              {line.units
                ? `Ordered ${line.units.ordered} · delivered ${line.units.delivered} · to deliver ${line.units.undelivered} · cancelled ${line.units.cancelled} · returned ${line.units.returned}${line.units.requested ? ` · return requested ${line.units.requested}` : ""}`
                : `Ordered ${line.quantity}`}
            </p>
            {line.units && row.status !== "cancelled" ? <ItemAction orderId={row.id} line={line} onDone={done} /> : null}
            {isSuperAdmin ? <CommissionHold line={line} onDone={done} /> : null}
          </div>
        ))}
      </section>
      {row.status !== "cancelled" ? <CodPayments orderId={row.id} onDone={onChanged} /> : null}
      {lines && row.status !== "cancelled" ? <IssueInvoice orderId={row.id} shipping={shipping} onDone={onChanged} /> : null}
    </div>
  );
}
