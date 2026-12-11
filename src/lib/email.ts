import "server-only";
import type { Order, OrderItem } from "@prisma/client";
import { db } from "./db";
import { getSettings, fillPlaceholders } from "./settings";
import { PAYMENT_METHOD_LABELS, formatPrice } from "./format";
import type { Settings } from "./settings-defaults";

/**
 * Email notifications via SMTP (works with any provider: Gmail Workspace,
 * Brevo, Mailgun, Postmark SMTP, Amazon SES...). When SMTP is not configured
 * nothing is sent — the attempt is logged as SKIPPED_NOT_CONFIGURED and the
 * admin panel shows a warning. We never pretend an email was sent.
 */
export function isEmailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

export type TemplateKey = "orderConfirmation" | "orderProcessing" | "orderShipped" | "orderCancelled";

export const TEMPLATE_LABELS: Record<TemplateKey, string> = {
  orderConfirmation: "Potvrda porudžbine",
  orderProcessing: "Porudžbina u pripremi",
  orderShipped: "Porudžbina poslata",
  orderCancelled: "Porudžbina otkazana",
};

async function send(to: string, subject: string, text: string, template: string, orderId?: string) {
  if (!isEmailConfigured()) {
    await db.emailLog.create({ data: { to, subject, template, status: "SKIPPED_NOT_CONFIGURED", orderId } });
    return { sent: false, reason: "not_configured" as const };
  }
  try {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
    });
    await transport.sendMail({ from: process.env.SMTP_FROM, to, subject, text, html: textToHtml(text) });
    await db.emailLog.create({ data: { to, subject, template, status: "SENT", orderId } });
    return { sent: true as const };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error("[email] send failed", error);
    await db.emailLog.create({ data: { to, subject, template, status: "FAILED", error, orderId } });
    return { sent: false, reason: "failed" as const, error };
  }
}

function textToHtml(text: string) {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<div style="font-family:Georgia,serif;color:#3B2F2A;line-height:1.6;max-width:560px;margin:auto;padding:24px;background:#FBF8F3">${esc
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
    .join("")}</div>`;
}

export function orderVars(order: Order & { items: OrderItem[] }, s: Settings) {
  const items = order.items
    .map((i) => `• ${i.productName}${i.variantName ? ` (${i.variantName})` : ""} × ${i.quantity} — ${formatPrice(i.lineTotal)}`)
    .join("\n");
  let paymentInstructions = "";
  if (order.paymentMethod === "BANK_TRANSFER") {
    paymentInstructions = `Podaci za uplatu:\nPrimalac: ${s.payments.bankAccountHolder}\nBanka: ${s.payments.bankName}\nRačun: ${s.payments.bankAccountNumber}\nPoziv na broj: ${order.number}\nIznos: ${formatPrice(order.total)}`;
  } else if (order.paymentMethod === "COD") {
    paymentInstructions = `Iznos od ${formatPrice(order.total)} plaćate kuriru prilikom preuzimanja.`;
  }
  return {
    ime: order.firstName,
    prezime: order.lastName,
    brojPorudzbine: order.number,
    stavke: items,
    ukupno: formatPrice(order.total),
    nacinPlacanja: PAYMENT_METHOD_LABELS[order.paymentMethod],
    uputstvoZaPlacanje: paymentInstructions,
    adresa: `${order.street} ${order.streetNumber}${order.apartment ? `, ${order.apartment}` : ""}, ${order.postalCode} ${order.city}`,
  };
}

export async function sendOrderEmail(orderId: string, template: TemplateKey) {
  const s = await getSettings();
  if (!s.notifications.sendCustomerEmails) return { sent: false, reason: "disabled" as const };
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return { sent: false, reason: "not_found" as const };
  const t = s.emailTemplates as Record<string, string>;
  const vars = orderVars(order, s);
  const subject = fillPlaceholders(t[`${template}Subject`], s, vars);
  const body = fillPlaceholders(t[`${template}Body`], s, vars);
  const result = await send(order.email, subject, body, template, order.id);
  await db.orderEvent.create({
    data: {
      orderId,
      type: "email",
      message: result.sent
        ? `Email „${TEMPLATE_LABELS[template]}“ poslat kupcu.`
        : result.reason === "not_configured"
          ? `Email „${TEMPLATE_LABELS[template]}“ NIJE poslat — email nije podešen.`
          : `Slanje emaila „${TEMPLATE_LABELS[template]}“ nije uspelo.`,
    },
  });
  return result;
}

export async function notifyAdminsNewOrder(orderId: string) {
  const s = await getSettings();
  if (!s.notifications.notifyAdminOnNewOrder) return;
  const recipients = s.notifications.adminEmails
    .split(/[,;\s]+/)
    .map((e) => e.trim())
    .filter(Boolean);
  if (!recipients.length) return;
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return;
  const vars = orderVars(order, s);
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const body = `Nova porudžbina #${order.number}\n\nKupac: ${order.firstName} ${order.lastName}\nTelefon: ${order.phone}\nEmail: ${order.email}\nAdresa: ${vars.adresa}\n\n${vars.stavke}\n\nUkupno: ${vars.ukupno}\nPlaćanje: ${vars.nacinPlacanja}\n\n${base}/admin/porudzbine/${order.id}`;
  for (const to of recipients) {
    await send(to, `Nova porudžbina #${order.number} — ${vars.ukupno}`, body, "adminNewOrder", order.id);
  }
}
