"use server";

import { after } from "next/server";
import { db } from "@/lib/db";
import { checkoutSchema, contactSchema, fieldErrors, firstError, newsletterSchema } from "@/lib/validation";
import { CheckoutError, createOrder } from "@/lib/orders";
import { notifyAdminsNewOrder, sendOrderEmail } from "@/lib/email";
import { getProvider } from "@/lib/payments";
import { rateLimit } from "@/lib/ratelimit";

export type FormState = { ok?: boolean; error?: string } | null;

export async function subscribeNewsletter(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await rateLimit("newsletter", 10, 60_000))) return { error: "Previše pokušaja. Pokušajte ponovo za minut." };
  const parsed = newsletterSchema.safeParse({
    email: fd.get("email"),
    firstName: fd.get("firstName") ?? "",
    source: fd.get("source") ?? undefined,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { email, firstName, source } = parsed.data;
  await db.newsletterSubscriber.upsert({
    where: { email },
    create: { email, firstName: firstName || null, source },
    update: firstName ? { firstName } : {},
  });
  // Optional: forward to an email-marketing provider (Mailchimp/Brevo/… via Zapier/Make or own endpoint).
  const hook = process.env.NEWSLETTER_WEBHOOK_URL;
  if (hook) {
    after(async () => {
      await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, firstName }) }).catch((e) =>
        console.error("[newsletter] webhook failed", e),
      );
    });
  }
  return { ok: true };
}

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await rateLimit("contact", 5, 60_000))) return { error: "Previše pokušaja. Pokušajte ponovo za minut." };
  const parsed = contactSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const m = await db.contactMessage.create({ data: { ...parsed.data, phone: parsed.data.phone || null } });
  await db.adminNotification.create({
    data: { type: "contact", title: `Nova poruka: ${m.name}`, body: m.message.slice(0, 140), link: "/admin/poruke" },
  });
  return { ok: true };
}

export type PlaceOrderResult =
  | { ok: true; redirect: string }
  | { ok: false; error: string; fields?: Record<string, string> };

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  if (!(await rateLimit("checkout", 8, 60_000))) return { ok: false, error: "Previše pokušaja. Sačekajte trenutak i pokušajte ponovo." };
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error), fields: fieldErrors(parsed.error) };

  try {
    const order = await createOrder(parsed.data);
    const isNew = Date.now() - order.createdAt.getTime() < 30_000;
    if (isNew) {
      after(async () => {
        try {
          await sendOrderEmail(order.id, "orderConfirmation");
          await notifyAdminsNewOrder(order.id);
        } catch (e) {
          console.error("[order] post-order notifications failed", e);
        }
      });
    }
    const provider = getProvider(order.paymentMethod);
    const init = await provider.initiate(order);
    if (init.type === "redirect") return { ok: true, redirect: init.url };
    return { ok: true, redirect: `/porudzbina/${order.number}?t=${order.accessToken}` };
  } catch (e) {
    if (e instanceof CheckoutError) return { ok: false, error: e.message };
    console.error("[checkout] failed", e);
    return { ok: false, error: "Došlo je do greške pri kreiranju porudžbine. Molimo pokušajte ponovo." };
  }
}
