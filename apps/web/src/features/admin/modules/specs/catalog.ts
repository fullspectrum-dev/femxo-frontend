import type { ModuleSpec, ViewSpec } from "../types";
import { archiveActions, destructive } from "./shared";

// Products, brands and categories.

const brandsView: ViewSpec = {
  key: "brands",
  label: "Brands",
  dataset: "brands",
  entity: "brand",
  searchPlaceholder: "Search brands",
  searchKeys: ["name", "slug"],
  columns: [
    { key: "name", header: "Brand", primary: true, sub: "slug" },
    { key: "created", header: "Added", format: "date", hideOnMobile: true },
    { key: "updated", header: "Updated", format: "date", hideOnMobile: true },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["active", "archived"],
  details: [
    { label: "Web address", key: "slug" },
    { label: "Added", key: "created", format: "date" },
    { label: "Updated", key: "updated", format: "date" },
  ],
  recordName: (r) => String(r.name),
  actions: archiveActions("brand", "It can no longer be picked for new products. Existing products keep it."),
  empty: { title: "No brands yet", message: "Add the brands your products are sold under." },
  pageSize: 10,
};

const categoriesView: ViewSpec = {
  key: "categories",
  label: "Categories",
  dataset: "categories",
  entity: "category",
  searchPlaceholder: "Search categories",
  searchKeys: ["path", "slug"],
  columns: [
    { key: "path", header: "Category", primary: true, sub: "slug" },
    { key: "level", header: "Level", format: "count" },
    { key: "order", header: "Position", format: "count", hideOnMobile: true },
    { key: "status", header: "Status", format: "status" },
  ],
  statuses: ["active", "archived"],
  details: [
    { label: "Parent", key: "parent" },
    { label: "Level", key: "level", format: "count" },
    { label: "Position", key: "order", format: "count" },
    { label: "Web address", key: "slug" },
  ],
  recordName: (r) => String(r.path),
  actions: archiveActions("category", "It disappears from the storefront aisles. Products in it keep their category."),
  empty: { title: "No categories yet", message: "Build the aisle tree shoppers browse." },
  pageSize: 12,
};

export const productsModule: ModuleSpec = {
  key: "products",
  title: "Products & Catalog",
  description: "SKUs, prices by partner tier, and GST. No price can exceed MRP.",
  views: [
    {
      key: "products",
      label: "Products",
      dataset: "products",
      entity: "product",
      searchPlaceholder: "Search product, SKU or brand",
      searchKeys: ["name", "sku", "brand", "category"],
      columns: [
        { key: "name", header: "Product", primary: true, sortable: true, sub: "sku" },
        { key: "category", header: "Category", sortable: true },
        { key: "mrp", header: "MRP", format: "inr", sortable: true },
        { key: "dealerPrice", header: "Dealer price", format: "inr", hideOnMobile: true },
        { key: "gst", header: "GST", format: "gst" },
        { key: "status", header: "Status", format: "status" },
      ],
      statuses: ["active", "draft", "archived"],
      details: [
        { label: "SKU", key: "sku" },
        { label: "Brand", key: "brand" },
        { label: "Category", key: "category" },
        { label: "MRP", key: "mrp", format: "inr" },
        { label: "Dealer price", key: "dealerPrice", format: "inr" },
        { label: "GST", key: "gst", format: "gst" },
      ],
      recordName: (r) => `${r.sku} · ${r.name}`,
      subtitle: (r) => `${r.brand} · ${r.category}`,
      actions: [
        { key: "publish", label: "Publish", from: ["draft"], to: "active", variant: "primary", toast: (r) => `${r.name} is live in the catalogue.` },
        {
          key: "archive", label: "Archive", from: ["active", "draft"], to: "archived", variant: "danger",
          confirm: destructive("Archive product", "It disappears from ordering apps. Past orders keep it.", "Archive product"),
          toast: (r) => `${r.name} archived.`,
        },
        { key: "restore", label: "Restore", from: ["archived"], to: "active", variant: "secondary", toast: (r) => `${r.name} restored.` },
      ],
      empty: { title: "No records yet", message: "Create the first product to start the catalogue." },
      pageSize: 8,
    },
    brandsView,
    categoriesView,
  ],
};
