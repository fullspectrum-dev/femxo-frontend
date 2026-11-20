import { z } from "zod";
import { Banner, Category, ProductSummary } from "./catalog";

// The home layout of femxo-backend's campaigns (ADR 0022, GET /store/v1/home), mirrored here, plus the products and
// categories the store adapter resolves for it. `eta` is always null and never shown (Phase 7 is reserved).

export const CAMPAIGN_THEMES = ["everyday", "diwali", "holi", "summer", "chhath", "monsoon", "wedding"] as const;
export const CampaignTheme = z.enum(CAMPAIGN_THEMES);
export type CampaignTheme = z.infer<typeof CampaignTheme>;

export const CampaignAudience = z.enum(["all", "prime", "new"]);
export type CampaignAudience = z.infer<typeof CampaignAudience>;

export const PublicCoupon = z.object({
  id: z.string(),
  code: z.string(),
  kind: z.string(),
  percentBp: z.number().int().nullable(),
  fixedPaise: z.number().int().nullable(),
  maxDiscountPaise: z.number().int().nullable(),
  minOrderPaise: z.number().int(),
  validUntil: z.string(),
  primeOnly: z.boolean(),
});
export type PublicCoupon = z.infer<typeof PublicCoupon>;

export const CollectionSource = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("curated"), productIds: z.array(z.string()) }),
  z.object({
    kind: z.literal("rule"),
    categoryId: z.string().optional(),
    brandId: z.string().optional(),
    minDiscountPercent: z.number().int().optional(),
    sort: z.enum(["discount", "price_asc", "price_desc", "newest"]).default("discount"),
    limit: z.number().int().default(12),
  }),
]);
export type CollectionSource = z.infer<typeof CollectionSource>;

const tag = { id: z.string(), campaign: z.string(), audience: CampaignAudience, position: z.number().int() };
const collection = z.object({ key: z.string(), title: z.string(), source: CollectionSource });

/** A placement as the API sends it (before the adapter resolves products and categories). */
export const ApiPlacement = z.discriminatedUnion("type", [
  z.object({ ...tag, type: z.literal("hero"), title: z.string(), subtitle: z.string().optional(), cta: z.object({ label: z.string(), href: z.string() }), image: z.string().optional() }),
  z.object({ ...tag, type: z.literal("banner_row"), banners: z.array(z.object({ title: z.string(), subtitle: z.string().optional(), href: z.string(), image: z.string().optional() })) }),
  z.object({ ...tag, type: z.literal("collection_rail"), title: z.string(), collection }),
  z.object({ ...tag, type: z.literal("category_grid"), title: z.string(), categoryIds: z.array(z.string()) }),
  z.object({ ...tag, type: z.literal("coupon_strip"), title: z.string().optional(), coupons: z.array(PublicCoupon) }),
  z.object({ ...tag, type: z.literal("flash_deal"), title: z.string(), endsAt: z.string(), collection }),
]);
export type ApiPlacement = z.infer<typeof ApiPlacement>;

/** Keeps the placements this storefront knows; others (checklist, recipe_rail until Phase 4, or anything newer) are left out. */
export const knownPlacements = (items: unknown[]): ApiPlacement[] => items.flatMap((item) => {
  const parsed = ApiPlacement.safeParse(item);
  return parsed.success ? [parsed.data] : [];
});

export const ApiHomeLayout = z.object({
  theme: CampaignTheme.catch("everyday"),
  strip: z.object({ text: z.string(), href: z.string().optional() }).nullable(),
  hero: z.unknown().nullable(),
  placements: z.array(z.unknown()),
  serverTime: z.string(),
  freeDeliveryThresholdPaise: z.number().int().positive().nullable(),
  eta: z.null(),
});
export type ApiHomeLayout = z.infer<typeof ApiHomeLayout>;

/** What the storefront renders: placements with their products, categories or banners in hand. */
export const Placement = z.discriminatedUnion("type", [
  z.object({ ...tag, type: z.literal("hero"), title: z.string(), subtitle: z.string().optional(), cta: z.object({ label: z.string(), href: z.string() }), image: z.string().optional() }),
  z.object({ ...tag, type: z.literal("banner_row"), banners: z.array(Banner) }),
  z.object({ ...tag, type: z.literal("collection_rail"), title: z.string(), products: z.array(ProductSummary) }),
  z.object({ ...tag, type: z.literal("category_grid"), title: z.string(), categories: z.array(Category) }),
  z.object({ ...tag, type: z.literal("coupon_strip"), title: z.string().optional(), coupons: z.array(PublicCoupon) }),
  z.object({ ...tag, type: z.literal("flash_deal"), title: z.string(), endsAt: z.string(), products: z.array(ProductSummary) }),
]);
export type Placement = z.infer<typeof Placement>;

export const HomeLayout = z.object({
  theme: CampaignTheme,
  strip: z.object({ text: z.string(), href: z.string().optional() }).nullable(),
  hero: Placement.nullable(),
  placements: z.array(Placement),
  serverTime: z.string(),
  freeDeliveryThresholdPaise: z.number().int().positive().nullable(),
  eta: z.null(),
});
export type HomeLayout = z.infer<typeof HomeLayout>;

/** No live campaign: the storefront shows its usual home page. */
export const isEmptyLayout = (l: Pick<HomeLayout, "theme" | "strip" | "hero" | "placements">) =>
  l.theme === "everyday" && !l.strip && !l.hero && l.placements.length === 0;
