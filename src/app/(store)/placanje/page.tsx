import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { availablePaymentMethods } from "@/lib/payments";
import { CheckoutForm } from "@/components/store/CheckoutForm";

export const metadata: Metadata = { title: "Plaćanje", robots: { index: false } };

export default async function CheckoutPage() {
  const s = await getSettings();
  const methods = availablePaymentMethods(s);
  return (
    <CheckoutForm
      methods={methods}
      storeOpen={s.store.open}
      closedMessage={s.store.closedMessage}
      bank={{ holder: s.payments.bankAccountHolder, account: s.payments.bankAccountNumber, bank: s.payments.bankName }}
    />
  );
}
