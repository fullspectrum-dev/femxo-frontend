import type { RecordRow } from "../data/records";
import { formatINR } from "@/lib/format";
import { productsModule } from "./specs/catalog";
import { customersModule, primeModule, reviewsModule } from "./specs/customers";
import { billingModule, financeModule, paymentsModule } from "./specs/finance";
import { approvalsModule, reportsModule, notificationsModule, integrationsModule } from "./specs/operations";
import { ordersModule } from "./specs/orders";
import { dealersModule, subDealersModule } from "./specs/partners";
import { usersModule, rolesModule, securityModule } from "./specs/users";
import { warehouseModule } from "./specs/warehouse";
import type { ModuleSpec } from "./types";

/*
 * Every admin module, described as data: columns, filters, forms, workflow
 * actions and timelines. ModulePage renders any of them, so modules share
 * one tested implementation instead of 15 copies. Actions mirror the state
 * machines in femxo-backend docs/admin-panel/system-design.md §9.
 * The specs live in ./specs, one file per area.
 */
export const MODULES: readonly ModuleSpec[] = [
  usersModule,
  rolesModule,
  securityModule,
  productsModule,
  approvalsModule,
  dealersModule,
  subDealersModule,
  warehouseModule,
  primeModule,
  customersModule,
  ordersModule,
  billingModule,
  financeModule,
  paymentsModule,
  reviewsModule,
  reportsModule,
  notificationsModule,
  integrationsModule,
];

export function getModule(key: ModuleSpec["key"]) {
  const spec = MODULES.find((module) => module.key === key);
  if (!spec) throw new Error(`Unknown admin module: ${key}`);
  return spec;
}

/** Amount shown in confirm dialogs. */
export function amountOf(row: RecordRow, key: string | undefined) {
  const value = key ? row[key] : null;
  return typeof value === "number" ? formatINR(value) : undefined;
}
