"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, FormField, SelectInput, TextInput, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api } from "@/features/auth/services/staff-api";
import type { RecordRow } from "../../data/records";

/*
 * A product's pack sizes and picture order (/catalog/admin/products/:id/...): change a pack's prices and barcode, archive or
 * restore it, add a new pack, and move pictures up or down (PUT images/order). The product form edits the product itself.
 */

type Prices = { purchase: number; dealer: number; subDealer: number; prime: number; selling: number; mrp: number };
type Variant = { id: string; sku: string; barcode: string; label?: string; status: "active" | "archived"; prices: Prices };
type Image = { id: string; alt: string; urls: { small: string } | null };

const TIERS: readonly [keyof Prices, string][] = [
  ["purchase", "Purchase"],
  ["dealer", "Dealer"],
  ["subDealer", "Sub-dealer"],
  ["prime", "Prime"],
  ["selling", "Selling"],
  ["mrp", "MRP"],
];
const UNITS = ["piece", "g", "kg", "ml", "l"] as const;

const messageOf = (error: unknown) =>
  error instanceof AuthApiError && error.message ? `${error.message.replace(/\.$/, "")}. Nothing was changed.` : "Couldn't save. Nothing was changed.";
const rupees = (paise: number) => String(paise / 100);
const toPaise = (text: string) => Math.round(Number(text) * 100);
/** Buying price ≤ dealer ≤ sub-dealer ≤ Prime ≤ selling ≤ MRP, all above zero. */
const pricesOk = (p: Record<keyof Prices, string>) => {
  const values = TIERS.map(([key]) => toPaise(p[key]));
  return values.every((v) => Number.isInteger(v) && v > 0) && values.every((v, i) => i === 0 || v >= values[i - 1]!);
};

function PriceInputs({ prices, onChange, disabled }: { prices: Record<keyof Prices, string>; onChange: (key: keyof Prices, value: string) => void; disabled: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {TIERS.map(([key, label]) => (
        <FormField key={key} label={`${label} (₹)`}>
          {({ inputId }) => <TextInput id={inputId} inputMode="decimal" value={prices[key]} onChange={(e) => onChange(key, e.target.value)} disabled={disabled} />}
        </FormField>
      ))}
    </div>
  );
}

function PackRow({ productId, variant, onDone }: { productId: string; variant: Variant; onDone: () => void }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [prices, setPrices] = useState(() => Object.fromEntries(TIERS.map(([k]) => [k, rupees(variant.prices[k])])) as Record<keyof Prices, string>);
  const [barcode, setBarcode] = useState(variant.barcode ?? "");
  const [busy, setBusy] = useState(false);
  const name = variant.label ?? variant.sku;

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await work();
      toast(done);
      setEditing(false);
      onDone();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }
  const save = () =>
    run(
      () =>
        api.patch(`/catalog/admin/products/${productId}/variants/${variant.id}`, {
          prices: Object.fromEntries(TIERS.map(([k]) => [k, toPaise(prices[k])])),
          ...(barcode.trim() !== (variant.barcode ?? "") ? { barcode: barcode.trim() } : {}),
        }),
      `${name}: prices saved.`
    );
  const toggle = () =>
    run(
      () => api.post(`/catalog/admin/products/${productId}/variants/${variant.id}/${variant.status === "active" ? "archive" : "restore"}`, {}),
      variant.status === "active" ? `${name} archived: no longer sold.` : `${name} restored.`
    );

  return (
    <div className="grid gap-2 rounded-[12px] border border-[var(--fx-border)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] font-medium">
          {name} <span className="text-[12px] fx-muted">· SKU {variant.sku}{variant.status === "archived" ? " · archived" : ""}</span>
        </p>
        <div className="flex gap-2">
          {variant.status === "active" ? (
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => setEditing((v) => !v)}>
              {editing ? "Close" : "Prices"}
            </Button>
          ) : null}
          <Button variant={variant.status === "active" ? "danger" : "secondary"} size="sm" disabled={busy} onClick={() => void toggle()}>
            {variant.status === "active" ? "Archive" : "Restore"}
          </Button>
        </div>
      </div>
      <p className="text-[12px] fx-muted">
        Selling ₹{rupees(variant.prices.selling)} · Prime ₹{rupees(variant.prices.prime)} · MRP ₹{rupees(variant.prices.mrp)}
      </p>
      {editing ? (
        <div className="grid gap-2">
          <PriceInputs prices={prices} onChange={(k, v) => setPrices((p) => ({ ...p, [k]: v }))} disabled={busy} />
          <FormField label="Barcode">{({ inputId }) => <TextInput id={inputId} value={barcode} maxLength={30} onChange={(e) => setBarcode(e.target.value)} disabled={busy} />}</FormField>
          {!pricesOk(prices) ? <p className="text-[12px] text-[var(--fx-danger,#c0392b)]">Prices must rise from purchase to MRP, each above zero.</p> : null}
          <div>
            <Button variant="primary" size="sm" disabled={busy || !pricesOk(prices)} onClick={() => void save()}>
              {busy ? "Saving…" : "Save prices"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AddPack({ productId, onDone }: { productId: string; onDone: () => void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState<(typeof UNITS)[number]>("piece");
  const [packOf, setPackOf] = useState("1");
  const [prices, setPrices] = useState(() => Object.fromEntries(TIERS.map(([k]) => [k, ""])) as Record<keyof Prices, string>);
  const [busy, setBusy] = useState(false);
  const valid = /^[A-Z0-9][A-Z0-9-]{1,31}$/.test(sku) && Number(amount) > 0 && Number.isInteger(Number(packOf)) && Number(packOf) >= 1 && pricesOk(prices);

  async function add() {
    setBusy(true);
    try {
      await api.post(`/catalog/admin/products/${productId}/variants`, {
        sku,
        ...(barcode.trim() ? { barcode: barcode.trim() } : {}),
        packOf: Number(packOf),
        measure: { amount: Number(amount), unit },
        prices: Object.fromEntries(TIERS.map(([k]) => [k, toPaise(prices[k])])),
      });
      toast(`Pack ${sku} added. Receive stock for it before it can sell.`);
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
        Add pack size
      </Button>
    );
  }
  return (
    <div className="grid gap-2 rounded-[12px] border border-[var(--fx-border)] p-3">
      <p className="text-[14px] font-semibold">Add pack size</p>
      <div className="grid grid-cols-2 gap-2">
        <FormField label="SKU">{({ inputId }) => <TextInput id={inputId} value={sku} maxLength={32} onChange={(e) => setSku(e.target.value.toUpperCase())} disabled={busy} />}</FormField>
        <FormField label="Barcode (optional)">{({ inputId }) => <TextInput id={inputId} value={barcode} maxLength={30} onChange={(e) => setBarcode(e.target.value)} disabled={busy} />}</FormField>
        <FormField label="Size">{({ inputId }) => <TextInput id={inputId} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={busy} />}</FormField>
        <FormField label="Unit">
          {({ inputId }) => (
            <SelectInput id={inputId} value={unit} onChange={(e) => setUnit(e.target.value as (typeof UNITS)[number])} disabled={busy}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </SelectInput>
          )}
        </FormField>
        <FormField label="Units in the pack">{({ inputId }) => <TextInput id={inputId} inputMode="numeric" value={packOf} onChange={(e) => setPackOf(e.target.value)} disabled={busy} />}</FormField>
      </div>
      <PriceInputs prices={prices} onChange={(k, v) => setPrices((p) => ({ ...p, [k]: v }))} disabled={busy} />
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" size="sm" disabled={busy || !valid} onClick={() => void add()}>
          {busy ? "Adding…" : "Add pack"}
        </Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function ImageOrder({ productId, images, onDone }: { productId: string; images: Image[]; onDone: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function move(index: number, by: -1 | 1) {
    const order = images.map((i) => i.id);
    const [moved] = order.splice(index, 1);
    order.splice(index + by, 0, moved!);
    setBusy(true);
    try {
      await api.put(`/catalog/admin/products/${productId}/images/order`, { imageIds: order });
      toast("Picture order saved. The first picture is the one shoppers see first.");
      onDone();
    } catch (error) {
      toast(messageOf(error), "error");
    } finally {
      setBusy(false);
    }
  }
  if (images.length < 2) return null;
  return (
    <section aria-label="Picture order" className="grid gap-2">
      <h3 className="text-[15px] font-semibold">Picture order</h3>
      {images.map((image, index) => (
        <div key={image.id} className="flex items-center gap-2">
          {image.urls?.small ? (
            // eslint-disable-next-line @next/next/no-img-element -- a plain thumbnail of an already-resized API image
            <img src={image.urls.small} alt={image.alt} className="size-10 rounded object-cover" />
          ) : (
            <span className="size-10 rounded bg-[var(--fx-border)]" />
          )}
          <span className="flex-1 truncate text-[13px]">{index === 0 ? "Main picture" : image.alt || `Picture ${index + 1}`}</span>
          <Button variant="ghost" size="sm" aria-label="Move up" disabled={busy || index === 0} onClick={() => void move(index, -1)}>
            ↑
          </Button>
          <Button variant="ghost" size="sm" aria-label="Move down" disabled={busy || index === images.length - 1} onClick={() => void move(index, 1)}>
            ↓
          </Button>
        </div>
      ))}
    </section>
  );
}

export function ProductPacks({ row, onChanged }: { row: RecordRow; onChanged: () => void }) {
  const [product, setProduct] = useState<{ variants: Variant[]; images: Image[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    try {
      setProduct((await api.get<{ product: { variants: Variant[]; images: Image[] } }>(`/catalog/admin/products/${row.id}`)).product);
    } catch {
      setFailed(true);
    }
  }, [row.id]);
  useEffect(() => {
    // load() only sets state once the request has answered.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  const done = () => {
    void load();
    onChanged();
  };

  if (failed) return <p className="text-[13px] fx-muted">Couldn&rsquo;t load the pack sizes.</p>;
  if (!product) return <p className="text-[13px] fx-muted">Loading pack sizes…</p>;
  return (
    <div className="grid gap-5">
      <section aria-label="Pack sizes" className="grid gap-2">
        <h3 className="text-[15px] font-semibold">Pack sizes</h3>
        {product.variants.map((variant) => (
          <PackRow key={`${variant.id}-${variant.status}-${variant.prices.selling}`} productId={row.id} variant={variant} onDone={done} />
        ))}
        <AddPack productId={row.id} onDone={done} />
      </section>
      <ImageOrder productId={row.id} images={product.images} onDone={done} />
    </div>
  );
}
