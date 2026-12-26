"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Timer } from "lucide-react";
import { t } from "@/i18n";

/** "2d 04:10:05" or "04:10:05" left; "00:00:00" once over. */
export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86_400);
  const clock = [Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60].map((n) => String(n).padStart(2, "0")).join(":");
  return days > 0 ? `${days}d ${clock}` : clock;
}

/**
 * A deal that ends at a fixed moment: its rail with a countdown, gone once the time is up. The clock runs on the server's
 * time (`serverTime`), so a phone with a wrong clock still counts down correctly.
 * shortcut: serverTime is as old as the cached page (seconds), so the countdown can lag by that much; fine for a deal clock.
 */
export function FlashDeal({ endsAt, serverTime, children }: { endsAt: string; serverTime: string; children: ReactNode }) {
  // Null until mounted: the server HTML and the first browser render agree, then the clock starts.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const offset = Date.parse(serverTime) - Date.now();
    const tick = () => setNow(Date.now() + offset);
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [serverTime]);

  const left = now === null ? null : Date.parse(endsAt) - now;
  if (left !== null && left <= 0) return null;
  return (
    <div data-testid="flash-deal">
      <p className="mx-auto flex w-full max-w-7xl items-center gap-2 px-4 pt-6 font-display text-sm font-semibold text-campaign">
        <Timer size={16} aria-hidden="true" />
        {t("campaign.flash.endsIn")}{" "}
        <span role="timer" aria-live="off" className="tabular-nums">
          {left === null ? "--:--:--" : formatRemaining(left)}
        </span>
      </p>
      {children}
    </div>
  );
}
