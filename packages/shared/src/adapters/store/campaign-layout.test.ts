import { describe, expect, it } from "vitest";
import { resolveLayout, type Snapshot } from "./store-adapter";
import { ApiHomeLayout, isEmptyLayout } from "../../contracts/campaign";

// The campaign layout from the API, with products and categories filled in from the catalogue snapshot (ADR 0022 §8).
const variant = (id: string, mrp: number, price: number) => ({ id, sku: id, barcode: "", label: "1 kg", mrp, price });
const product = (id: string, categoryId: string, mrp: number, price: number) => ({
  id, name: `Product ${id}`, slug: `p-${id}`, description: "", brandId: "b1", categoryId, categoryPath: ["dept", categoryId], gstRateBp: 0, variants: [variant(`v-${id}`, mrp, price)], images: [],
});
const snap = {
  at: 0,
  brands: [{ id: "b1", slug: "femxo", name: "Femxo" }],
  categories: [
    { id: "dept", slug: "staples", name: "Staples", parentId: null, image: "", productCount: 3 },
    { id: "puja", slug: "puja", name: "Puja", parentId: "dept", image: "", productCount: 3 },
  ],
  products: [product("a", "puja", 10_000, 9_000), product("b", "puja", 10_000, 5_000), product("c", "puja", 10_000, 9_900)],
} as unknown as Snapshot;

const tag = (type: string, position: number) => ({ id: `diwali:${position}`, campaign: "diwali", audience: "all", position, type });
const api = (placements: unknown[], hero: unknown = null) =>
  ApiHomeLayout.parse({ theme: "diwali", strip: { text: "Diwali is here" }, hero, placements, serverTime: "2026-10-18T00:00:00.000Z", freeDeliveryThresholdPaise: null, eta: null });

describe("resolveLayout", () => {
  it("keeps a curated collection's order, and drops products that are gone", () => {
    const layout = resolveLayout(api([{ ...tag("collection_rail", 1), title: "Lamps", collection: { key: "lamps", title: "Lamps", source: { kind: "curated", productIds: ["c", "gone", "a"] } } }]), snap);
    expect(layout.placements).toMatchObject([{ type: "collection_rail", title: "Lamps", products: [{ id: "c" }, { id: "a" }] }]);
  });

  it("runs a rule collection through the catalogue's own filter and sort, with its minimum discount", () => {
    const rule = { kind: "rule", categoryId: "puja", sort: "discount", minDiscountPercent: 10, limit: 12 };
    const layout = resolveLayout(api([{ ...tag("flash_deal", 2), title: "Deals", endsAt: "2026-10-18T06:30:00.000Z", collection: { key: "d", title: "D", source: rule } }]), snap);
    // b is 50 % off, a 10 % off; c (1 %) is under the minimum.
    expect(layout.placements).toMatchObject([{ type: "flash_deal", endsAt: "2026-10-18T06:30:00.000Z", products: [{ id: "b" }, { id: "a" }] }]);
  });

  it("leaves out empty rails, unknown categories, coupon strips with no coupons, and placement types this build doesn't render", () => {
    const layout = resolveLayout(
      api([
        { ...tag("collection_rail", 1), title: "Empty", collection: { key: "e", title: "E", source: { kind: "curated", productIds: ["gone"] } } },
        { ...tag("category_grid", 2), title: "Shop", categoryIds: ["missing", "puja"] },
        { ...tag("coupon_strip", 3), coupons: [] },
        { ...tag("checklist", 4), title: "Puja list", collection: { key: "e" } },
        { ...tag("recipe_rail", 5), title: "Recipes", recipeSlugs: ["kheer"] },
      ]),
      snap,
    );
    expect(layout.placements).toMatchObject([{ type: "category_grid", categories: [{ id: "puja" }] }]);
  });

  it("passes the hero through and gives banners stable ids", () => {
    const hero = { ...tag("hero", 0), title: "Light up Diwali", cta: { label: "Shop", href: "/c/puja" } };
    const layout = resolveLayout(api([{ ...tag("banner_row", 1), banners: [{ title: "Diyas", href: "/c/puja" }] }], hero), snap);
    expect(layout.hero).toMatchObject({ type: "hero", title: "Light up Diwali" });
    expect(layout.placements).toMatchObject([{ type: "banner_row", banners: [{ id: "diwali:1:0", title: "Diyas", href: "/c/puja" }] }]);
    expect(layout.eta).toBeNull();
  });

  it("reads an unknown theme as everyday, so a newer backend never breaks the page", () => {
    expect(ApiHomeLayout.parse({ ...api([]), theme: "neon" }).theme).toBe("everyday");
    expect(isEmptyLayout(resolveLayout(ApiHomeLayout.parse({ theme: "everyday", strip: null, hero: null, placements: [], serverTime: "x", freeDeliveryThresholdPaise: null, eta: null }), snap))).toBe(true);
  });
});
