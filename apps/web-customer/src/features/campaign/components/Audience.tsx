"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { CampaignAudience } from "@femxo/shared/contracts";
import { useSession } from "@/features/auth/components/SessionProvider";
import { getOrdersApi, getPrimeApi } from "@/lib/api";

/** What this shopper is: null while it isn't known yet (a gated placement stays hidden until then). */
interface Audience {
  prime: boolean | null;
  isNew: boolean | null;
}
const AudienceContext = createContext<Audience>({ prime: null, isNew: null });

/** Who may see a placement. "new" = signed out, or signed in with no order yet (ADR 0022, open item: the storefront's call). */
export function inAudience(audience: CampaignAudience, who: Audience): boolean {
  if (audience === "all") return true;
  return (audience === "prime" ? who.prime : who.isNew) === true;
}

/**
 * The home page is cached for everyone, so per-shopper placements are hidden in the browser (ADR 0022 §4). Asks the API only for
 * what the page needs: Prime status when a Prime placement is on it, one order when a "new customer" placement is.
 */
export function AudienceProvider({ needs, children }: { needs: { prime: boolean; isNew: boolean }; children: ReactNode }) {
  const { status, user } = useSession();
  const userId = status === "signed-in" ? (user?.id ?? null) : null;
  // The answer for one signed-in customer; never reused for another one after a sign-out and sign-in.
  const [fetched, setFetched] = useState<Audience & { userId: string } | null>(null);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const prime = needs.prime ? getPrimeApi().membership(controller.signal).then((m) => m.isPrime, () => null) : Promise.resolve(null);
    const isNew = needs.isNew ? getOrdersApi().list({ limit: 1 }, controller.signal).then((p) => p.items.length === 0, () => null) : Promise.resolve(null);
    void Promise.all([prime, isNew]).then(([p, n]) => {
      if (!controller.signal.aborted) setFetched({ prime: p, isNew: n, userId });
    });
    return () => controller.abort();
  }, [userId, needs.prime, needs.isNew]);

  const who: Audience =
    status === "signed-out" ? { prime: false, isNew: true } : userId && fetched?.userId === userId ? fetched : { prime: null, isNew: null };
  return <AudienceContext.Provider value={who}>{children}</AudienceContext.Provider>;
}

/** Shows its children only to the placement's audience. */
export function AudienceGate({ audience, children }: { audience: CampaignAudience; children: ReactNode }) {
  return inAudience(audience, useContext(AudienceContext)) ? children : null;
}
