import { formatINR } from "@femxo/shared";
import type { CheckoutConfig, PaymentMethod } from "@femxo/shared/contracts";

export interface MethodOption {
  enabled: boolean;
  /** Why it is off, or a note about its limits. */
  note: string | null;
}

export interface PaymentOptions {
  cod: MethodOption;
  online: MethodOption;
  /** The method to start on: online when it works, else COD, else none. */
  preferred: PaymentMethod | null;
  /** A reason no order of this size can be placed, or null. */
  tooLarge: string | null;
}

/**
 * What the customer may choose for an order of `totalPaise`, from the backend's public checkout config (GET /checkout/config), so
 * COD limits and a switched-off online payment are said BEFORE they press "Place order". If the config couldn't be read (null) nothing is
 * disabled: the server still decides, and its refusal is shown.
 */
export function paymentOptions(config: CheckoutConfig | null, totalPaise: number): PaymentOptions {
  if (!config) return { cod: { enabled: true, note: null }, online: { enabled: true, note: null }, preferred: "online", tooLarge: null };

  let cod: MethodOption;
  if (!config.codEnabled || config.codMaxPaise <= 0) cod = { enabled: false, note: "Cash on delivery isn't available right now." };
  else if (totalPaise > config.codMaxPaise) cod = { enabled: false, note: `Cash on delivery is available up to ${formatINR(config.codMaxPaise)} per order. Pay online for this one.` };
  else cod = { enabled: true, note: config.codOpenOrderLimit > 0 ? `Up to ${formatINR(config.codMaxPaise)} per order, and ${config.codOpenOrderLimit} open cash orders at a time.` : `Up to ${formatINR(config.codMaxPaise)} per order.` };

  const online: MethodOption = config.onlineEnabled ? { enabled: true, note: null } : { enabled: false, note: "Online payment isn't available right now." };
  const tooLarge = config.maxOrderPaise > 0 && totalPaise > config.maxOrderPaise ? `One order can come to at most ${formatINR(config.maxOrderPaise)}. Split this into two orders.` : null;
  return { cod, online, preferred: online.enabled ? "online" : cod.enabled ? "cod" : null, tooLarge };
}
