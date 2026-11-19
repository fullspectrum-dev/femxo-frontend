"use client";

import qrcode from "qrcode-generator";
import { QrCode, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { userMessage } from "@femxo/shared/api";
import type { PrimeApi } from "@femxo/shared/api";
import type { QrCard } from "@femxo/shared/contracts";
import { Button, Skeleton, useToast } from "@femxo/ui";

/** The QR as one SVG path (no HTML injection): a dark module is a 1×1 square at its row and column. */
export function qrPath(text: string): { size: number; d: string } {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  let d = "";
  for (let row = 0; row < size; row += 1) for (let col = 0; col < size; col += 1) if (qr.isDark(row, col)) d += `M${col} ${row}h1v1h-1z`;
  return { size, d };
}

const DATE = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/**
 * The member's Prime card for the store counter (GET /me/qr-card): staff scan it to see the member is Prime. "New code" makes a fresh
 * one (POST /me/qr-card/rotate), so a screenshot someone else has stops working.
 */
export function QrCardPanel({ prime }: { prime: () => PrimeApi }) {
  const toast = useToast();
  const [card, setCard] = useState<QrCard | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none" | "error">("loading");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setState("loading");
    try {
      setCard(await prime().qrCard());
      setState("ready");
    } catch {
      // No card is not an error on this page: a member whose Prime just ended simply has none.
      setState("none");
    }
  }, [prime]);

  useEffect(() => {
    void load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  const qr = useMemo(() => (card ? qrPath(card.payload) : null), [card]);

  async function rotate() {
    setBusy(true);
    try {
      setCard(await prime().rotateQrCard());
      toast("New code ready. The old one no longer works.");
    } catch (e) {
      toast(userMessage(e), { tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  if (state === "none") return null;
  return (
    <section aria-labelledby="qr-heading" className="grid gap-3 rounded-card border border-line bg-surface p-4 shadow-card sm:grid-cols-[auto_1fr] sm:items-center">
      {state === "loading" || !card || !qr ? (
        <div role="status">
          <span className="sr-only">Loading your Prime card…</span>
          <Skeleton className="size-44" />
        </div>
      ) : (
        <svg role="img" aria-label={`Prime card ${card.cardNo}`} viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} className="size-44 rounded-control bg-white p-1" shapeRendering="crispEdges">
          <rect x={-2} y={-2} width={qr.size + 4} height={qr.size + 4} fill="#fff" />
          <path d={qr.d} fill="#000" />
        </svg>
      )}
      <div className="grid gap-2">
        <h2 id="qr-heading" className="flex items-center gap-2 font-display text-base font-semibold">
          <QrCode size={18} aria-hidden="true" />
          Your Prime card
        </h2>
        <p className="text-sm text-ink-muted">Show this at a Femxo store counter. Staff scan it to confirm you are a Prime member.</p>
        {card ? (
          <p className="text-sm">
            Card <strong className="font-mono">{card.cardNo}</strong> · valid till <time dateTime={card.validUntil}>{DATE.format(new Date(card.validUntil))}</time>
          </p>
        ) : null}
        <div>
          <Button variant="secondary" size="sm" busy={busy} disabled={state !== "ready"} onClick={() => void rotate()}>
            <RefreshCw size={14} aria-hidden="true" />
            New code
          </Button>
        </div>
        <p className="text-xs text-ink-muted">Shared a screenshot by mistake? Make a new code and the old one stops working.</p>
      </div>
    </section>
  );
}
