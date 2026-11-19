import { describe, expect, it, vi } from "vitest";
import type { ApiAdapter, ApiRequest, ApiResponse } from "./adapter";
import { createOrdersApi } from "./orders-api";
import { createProductsApi } from "./products-api";
import { toLookup } from "./variants-lookup";

const item = (over = {}) => ({
  variantId: "v1",
  productId: "p1",
  name: "Basmati Rice",
  slug: "basmati-rice",
  image: { small: "/s.webp", medium: "/m.webp", large: "/l.webp" },
  label: "5 kg",
  packOf: 1,
  contains: null,
  mrp: 60000,
  price: 50000,
  tier: "selling",
  inStock: true,
  availableQty: 4,
  ...over,
});

const reply = (...responses: ApiResponse[]) => {
  const send = vi.fn<(req: ApiRequest) => Promise<ApiResponse>>();
  for (const r of responses) send.mockResolvedValueOnce(r);
  return { adapter: { send } satisfies ApiAdapter, send };
};

describe("toLookup", () => {
  it("builds a product and a variant per entry, with the caller's price and the backend's stock", () => {
    const { products, variants } = toLookup([item(), item({ variantId: "v2", label: "1 kg", price: 11000, mrp: 12000, availableQty: 0, inStock: false })]);
    expect(products).toHaveLength(1);
    expect(products[0]).toMatchObject({ id: "p1", name: "Basmati Rice", slug: "basmati-rice", image: "/m.webp" });
    expect(variants.v1!.variant).toMatchObject({ label: "5 kg", price: 50000, mrp: 60000, stock: 4, stockKnown: true });
    expect(variants.v2!.variant).toMatchObject({ stock: 0, stockKnown: true });
  });

  it("never lets a price exceed MRP, and says stock is unknown when the backend didn't send it", () => {
    const { variants } = toLookup([item({ price: 70000, availableQty: undefined, inStock: undefined })]);
    expect(variants.v1!.variant).toMatchObject({ mrp: 70000, price: 70000, stockKnown: false });
  });

  it("draws pack art when a product has no picture yet", () => {
    expect(toLookup([item({ image: null })]).products[0]!.image).toMatch(/^\/art\//);
  });
});

describe("ProductsApi.lookup", () => {
  it("asks /store/v1/catalog/variants with comma-separated ids", async () => {
    const { adapter, send } = reply({ status: 200, body: { items: [item()] } });
    const found = await createProductsApi(adapter).lookup({ variantIds: ["v1", "v1", "v2"] });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ method: "GET", path: "/store/v1/catalog/variants", query: { ids: "v1,v2" } }));
    expect(found.variants.v1).toBeDefined();
  });

  it("splits more than 50 ids into several requests", async () => {
    const ids = Array.from({ length: 120 }, (_, i) => `id${i}`);
    const { adapter, send } = reply({ status: 200, body: { items: [] } }, { status: 200, body: { items: [] } }, { status: 200, body: { items: [] } });
    await createProductsApi(adapter).lookup({ variantIds: ids });
    expect(send).toHaveBeenCalledTimes(3);
    expect((send.mock.calls[0]![0].query!.ids as string).split(",")).toHaveLength(50);
  });

  it("asks nothing for no ids", async () => {
    const { adapter, send } = reply();
    await expect(createProductsApi(adapter).lookup({ variantIds: [] })).resolves.toEqual({ products: [], variants: {} });
    expect(send).not.toHaveBeenCalled();
  });
});

describe("review eligibility and checkout config", () => {
  it("reads whether the customer may review a product, with the reason", async () => {
    const { adapter, send } = reply({ status: 200, body: { canReview: false, reason: "NOT_A_BUYER" } });
    await expect(createProductsApi(adapter).reviewEligibility("p1")).resolves.toEqual({ canReview: false, reason: "NOT_A_BUYER" });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ path: "/store/v1/products/p1/reviews/eligibility" }));
  });

  it("reads the public checkout config", async () => {
    const config = { codMaxPaise: 500000, codOpenOrderLimit: 2, codEnabled: true, onlineEnabled: true, deliveryChargePaise: 0, maxOrderPaise: 50000000 };
    const { adapter, send } = reply({ status: 200, body: config });
    await expect(createOrdersApi(adapter).checkoutConfig()).resolves.toEqual(config);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ method: "GET", path: "/store/v1/checkout/config" }));
  });
});
