import { z } from "zod";
import type { CatalogLookup } from "../contracts/catalog";
import { packArtUrl } from "../lib/pack-art";

/** One entry of `GET /store/v1/catalog/variants?ids=`: what the cart, orders and wishlist need to show a variant. */
export const VariantInfo = z.object({
  variantId: z.string(),
  productId: z.string(),
  name: z.string(),
  slug: z.string(),
  /** The main picture in its served sizes, or null until one is uploaded. */
  image: z.object({ small: z.string().optional(), medium: z.string().optional(), large: z.string().optional() }).nullable().optional(),
  label: z.string(),
  packOf: z.number().optional(),
  contains: z.object({ variantId: z.string(), quantity: z.number() }).nullable().optional(),
  mrp: z.number().int(),
  /** At the caller's tier (a Prime member's lower price, the selling price for a guest). */
  price: z.number().int(),
  regularPrice: z.number().int().optional(),
  tier: z.string().optional(),
  inStock: z.boolean().optional(),
  availableQty: z.number().int().optional(),
});
export type VariantInfo = z.infer<typeof VariantInfo>;
export const VariantsResponse = z.object({ items: z.array(VariantInfo) });

/** The most ids one request may carry (the backend's limit). */
export const VARIANTS_PER_REQUEST = 50;

/** Used when the backend sends no stock for a variant (its stock lookup failed): orderable up to this many. */
const ORDERABLE_UP_TO = 10;

/**
 * Turns the backend's variant list into the shapes the screens use: a product (name, picture, link) and a variant (pack, MRP, price)
 * per entry. Brand, category and ratings are not part of this answer, so they stay empty rather than invented.
 */
export function toLookup(items: readonly VariantInfo[]): CatalogLookup {
  const products = new Map<string, CatalogLookup["products"][number]>();
  const variants: CatalogLookup["variants"] = {};
  for (const item of items) {
    const image = item.image?.medium ?? item.image?.large ?? item.image?.small ?? packArtUrl({ name: item.name, brand: "Femxo", toneKey: item.productId });
    const price = item.price;
    if (!products.has(item.productId)) {
      products.set(item.productId, {
        id: item.productId,
        slug: item.slug,
        name: item.name,
        brand: { id: "", slug: "", name: "" },
        categoryId: "",
        image,
        rating: 0,
        ratingCount: 0,
        fromPrice: price,
        variantId: item.variantId,
        variantCount: 1,
        packLabel: item.label,
        fromPrimePrice: price,
        mrp: Math.max(item.mrp, price),
        inStock: item.inStock !== false,
        primeExclusive: false,
        badges: [],
      });
    }
    variants[item.variantId] = {
      productId: item.productId,
      variant: {
        id: item.variantId,
        sku: "",
        label: item.label,
        mrp: Math.max(item.mrp, price),
        price,
        primePrice: price,
        gstBps: 0,
        stock: item.availableQty ?? ORDERABLE_UP_TO,
        stockKnown: item.availableQty !== undefined,
        maxPerOrder: 50,
        bestBefore: null,
      },
    };
  }
  return { products: [...products.values()], variants };
}
