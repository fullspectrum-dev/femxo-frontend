"use client";

import { useEffect, useState } from "react";
import { Button, useToast } from "@/components/admin-ui";
import { AuthApiError } from "@/features/auth/services/auth-client";
import { api } from "@/features/auth/services/staff-api";
import { rangeOf } from "../../services/direct-reports.service";

/*
 * Above a live report: totals for the chosen days (the first page's `totals`) and "Export CSV" (GET <report>/export, up to
 * 10 000 rows; every export is written to the audit log).
 */

type Totals = Record<string, { count: number; amountPaise?: number }>;

const label = (key: string) => key.replace(/_/g, " ");
const inr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function ReportBanner({ path, file, from, to }: { path: string; file: string; from?: string; to?: string }) {
  const toast = useToast();
  const [totals, setTotals] = useState<Totals | null>(null);
  const [busy, setBusy] = useState(false);
  const range = rangeOf(from, to);

  useEffect(() => {
    let live = true;
    api
      .get<{ totals?: Totals }>(path, { ...rangeOf(from, to), limit: 1 })
      .then((res) => live && setTotals(res.totals ?? {}))
      .catch(() => live && setTotals(null));
    return () => {
      live = false;
    };
  }, [path, from, to]);

  async function exportCsv() {
    setBusy(true);
    try {
      const csv = await api.text(`${path}/export`, range);
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${file}-${range.from.slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast("CSV downloaded. The export is recorded in the audit log.");
    } catch (error) {
      toast(error instanceof AuthApiError && error.message ? error.message : "Couldn't export. Try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  const entries = Object.entries(totals ?? {});
  return (
    <div className="fx-card flex flex-wrap items-center justify-between gap-3 p-3">
      <p className="text-[13px]">
        {entries.length
          ? entries.map(([key, t]) => `${label(key)} ${t.count}${t.amountPaise !== undefined ? ` (${inr(t.amountPaise)})` : ""}`).join(" · ")
          : totals
            ? "Nothing in these days."
            : "Totals for the chosen days appear here."}
      </p>
      <Button variant="secondary" size="sm" disabled={busy} onClick={() => void exportCsv()}>
        {busy ? "Exporting…" : "Export CSV"}
      </Button>
    </div>
  );
}

export const OrdersReportBanner = ({ from, to }: { from?: string; to?: string }) => <ReportBanner path="/reports/orders" file="orders" from={from} to={to} />;
export const CodReportBanner = ({ from, to }: { from?: string; to?: string }) => <ReportBanner path="/reports/cod-collections" file="cod-collections" from={from} to={to} />;
