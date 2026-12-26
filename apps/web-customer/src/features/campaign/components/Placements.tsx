import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { HomeLayout, Placement } from "@femxo/shared/contracts";
import { BannerRow } from "@/features/catalog/components/BannerRow";
import { CategoryTiles } from "@/features/catalog/components/CategoryTiles";
import { ProductRail } from "@/features/catalog/components/ProductRail";
import { AudienceGate, AudienceProvider } from "./Audience";
import { CouponStrip } from "./CouponStrip";
import { FlashDeal } from "./FlashDeal";

/** The campaign's one-line strip above the page, on the soft campaign colour. */
export function ThemeStrip({ strip }: { strip: NonNullable<HomeLayout["strip"]> }) {
  const body = (
    <>
      <span>{strip.text}</span>
      {strip.href ? <ArrowRight size={16} aria-hidden="true" /> : null}
    </>
  );
  const classes = "mx-auto flex w-full max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center font-display text-sm font-semibold";
  return (
    <div className="bg-campaign-soft text-on-campaign-soft" data-testid="theme-strip">
      {strip.href ? (
        <Link href={strip.href} className={`${classes} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus`}>
          {body}
        </Link>
      ) : (
        <p className={classes}>{body}</p>
      )}
    </div>
  );
}

function PlacementView({ placement, serverTime }: { placement: Placement; serverTime: string }) {
  switch (placement.type) {
    case "banner_row":
      return <BannerRow banners={placement.banners} />;
    case "category_grid":
      return <CategoryTiles categories={placement.categories} title={placement.title} />;
    case "collection_rail":
      return <ProductRail title={placement.title} products={placement.products} />;
    case "coupon_strip":
      return <CouponStrip title={placement.title} coupons={placement.coupons} />;
    case "flash_deal":
      return (
        <FlashDeal endsAt={placement.endsAt} serverTime={serverTime}>
          <ProductRail title={placement.title} products={placement.products} />
        </FlashDeal>
      );
    case "hero":
      return null; // The hero has its own slot at the top of the page.
  }
}

/** The live campaigns' placements in position order; ones for Prime members or new customers show only to them. */
export function CampaignPlacements({ layout }: { layout: HomeLayout }) {
  if (layout.placements.length === 0) return null;
  const needs = { prime: layout.placements.some((p) => p.audience === "prime"), isNew: layout.placements.some((p) => p.audience === "new") };
  return (
    <AudienceProvider needs={needs}>
      {layout.placements.map((placement) =>
        placement.audience === "all" ? (
          <PlacementView key={placement.id} placement={placement} serverTime={layout.serverTime} />
        ) : (
          <AudienceGate key={placement.id} audience={placement.audience}>
            <PlacementView placement={placement} serverTime={layout.serverTime} />
          </AudienceGate>
        ),
      )}
    </AudienceProvider>
  );
}
