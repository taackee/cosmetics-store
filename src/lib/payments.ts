import "server-only";
import type { Order, PaymentMethod } from "@prisma/client";
import type { Settings } from "./settings-defaults";

/**
 * Payment provider abstraction.
 *
 * Each method implements `PaymentProvider`. Offline methods (COD, bank transfer)
 * are fully functional. Online card payment is a stub until a real provider
 * (e.g. a Serbian bank/PSP such as those offering 3-D Secure hosted payment
 * pages) is contracted — see docs/PAYMENTS.md for how to implement `initiate`
 * and the webhook. The card method is NEVER offered at checkout unless it is
 * both enabled in the admin panel and configured via environment variables.
 */
export type PaymentInitResult =
  | { type: "none" } // offline — nothing to do, show confirmation page
  | { type: "redirect"; url: string }; // redirect customer to provider's hosted page

export interface PaymentProvider {
  method: PaymentMethod;
  label: string;
  description(s: Settings): string;
  isEnabled(s: Settings): boolean;
  isConfigured(): boolean;
  initiate(order: Order): Promise<PaymentInitResult>;
}

const cod: PaymentProvider = {
  method: "COD",
  label: "Plaćanje pouzećem",
  description: (s) => s.payments.codDescription,
  isEnabled: (s) => s.payments.codEnabled,
  isConfigured: () => true,
  initiate: async () => ({ type: "none" }),
};

const bank: PaymentProvider = {
  method: "BANK_TRANSFER",
  label: "Uplata na račun",
  description: (s) => s.payments.bankDescription,
  isEnabled: (s) => s.payments.bankEnabled,
  isConfigured: () => true,
  initiate: async () => ({ type: "none" }),
};

const card: PaymentProvider = {
  method: "CARD",
  label: "Platna kartica",
  description: (s) => s.payments.cardDescription,
  isEnabled: (s) => s.payments.cardEnabled,
  isConfigured: () => !!(process.env.CARD_PROVIDER && process.env.CARD_PROVIDER_MERCHANT_ID && process.env.CARD_PROVIDER_SECRET),
  initiate: async () => {
    // TODO: implement the contracted provider's hosted-payment-page flow here.
    throw new Error("Online plaćanje karticom još nije povezano sa platnim provajderom.");
  },
};

export const PAYMENT_PROVIDERS: PaymentProvider[] = [cod, bank, card];

export function getProvider(method: PaymentMethod) {
  const p = PAYMENT_PROVIDERS.find((x) => x.method === method);
  if (!p) throw new Error("Nepoznat način plaćanja");
  return p;
}

/** Methods a customer can actually choose right now. */
export function availablePaymentMethods(s: Settings) {
  return PAYMENT_PROVIDERS.filter((p) => p.isEnabled(s) && p.isConfigured()).map((p) => ({
    method: p.method,
    label: p.label,
    description: p.description(s),
  }));
}
