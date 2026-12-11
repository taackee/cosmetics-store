"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { OrderStatus, PaymentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { restoreStock, statusChangeMessage, paymentChangeMessage } from "@/lib/orders";
import { sendOrderEmail, type TemplateKey } from "@/lib/email";
import { serbianPhone } from "@/lib/validation";
import { formatPhone } from "@/lib/format";

const STATUSES = ["NEW", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"] as const;
const PAY = ["PENDING", "PAID", "PARTIALLY_PAID", "FAILED", "REFUNDED"] as const;

const EMAIL_FOR_STATUS: Partial<Record<OrderStatus, TemplateKey>> = {
  CONFIRMED: "orderProcessing",
  PROCESSING: "orderProcessing",
  SHIPPED: "orderShipped",
  CANCELLED: "orderCancelled",
};

function back(id: string, msg: string): never {
  revalidatePath(`/admin/porudzbine/${id}`);
  revalidatePath("/admin/porudzbine");
  revalidatePath("/admin");
  redirect(`/admin/porudzbine/${id}?msg=${encodeURIComponent(msg)}`);
}

export async function updateOrderStatus(orderId: string, fd: FormData) {
  const admin = await requireAdmin();
  const status = z.enum(STATUSES).parse(fd.get("status"));
  const notify = fd.get("notify") === "on";
  const restock = fd.get("restock") === "on";
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId } });
  if (order.status === status) back(orderId, "Status je nepromenjen.");

  await db.$transaction([
    db.order.update({ where: { id: orderId }, data: { status } }),
    db.orderEvent.create({ data: { orderId, type: "status_change", message: statusChangeMessage(order.status, status), adminUserId: admin.id } }),
  ]);
  if ((status === "CANCELLED" || status === "RETURNED") && restock) {
    await restoreStock(orderId, status === "CANCELLED" ? "ORDER_CANCELLED" : "RETURN", admin.id);
    await db.orderEvent.create({ data: { orderId, type: "note", message: "Zalihe su vraćene u magacin.", adminUserId: admin.id } });
  }
  let msg = "Status je ažuriran.";
  const tpl = EMAIL_FOR_STATUS[status];
  if (notify && tpl) {
    const r = await sendOrderEmail(orderId, tpl);
    msg += r.sent ? " Kupac je obavešten emailom." : r.reason === "not_configured" ? " Email NIJE poslat — email nije podešen." : " Slanje emaila nije uspelo.";
  }
  back(orderId, msg);
}

export async function updatePaymentStatus(orderId: string, fd: FormData) {
  const admin = await requireAdmin();
  const paymentStatus = z.enum(PAY).parse(fd.get("paymentStatus")) as PaymentStatus;
  const reference = z.string().trim().max(120).parse(fd.get("paymentReference") ?? "");
  const amountRaw = String(fd.get("amountPaid") ?? "").replace(/[^\d]/g, "");
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId } });
  const amountPaid =
    paymentStatus === "PAID" ? order.total : paymentStatus === "PARTIALLY_PAID" ? Math.min(order.total, Number(amountRaw) || order.amountPaid) : paymentStatus === "REFUNDED" ? 0 : order.amountPaid;
  await db.$transaction([
    db.order.update({
      where: { id: orderId },
      data: {
        paymentStatus,
        paymentReference: reference || null,
        amountPaid,
        refundedAmount: paymentStatus === "REFUNDED" ? order.total : order.refundedAmount,
      },
    }),
    db.orderEvent.create({
      data: { orderId, type: "payment_change", message: paymentChangeMessage(order.paymentStatus, paymentStatus) + (reference ? ` (ref: ${reference})` : ""), adminUserId: admin.id },
    }),
  ]);
  back(orderId, "Status plaćanja je ažuriran.");
}

const customerSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone: serbianPhone,
  email: z.string().trim().toLowerCase().email(),
  city: z.string().trim().min(1).max(80),
  postalCode: z.string().trim().regex(/^\d{5}$/, "Poštanski broj mora imati 5 cifara."),
  street: z.string().trim().min(1).max(120),
  streetNumber: z.string().trim().min(1).max(20),
  apartment: z.string().trim().max(60),
  deliveryNote: z.string().trim().max(500),
});

export async function updateOrderCustomer(orderId: string, fd: FormData) {
  const admin = await requireAdmin();
  const parsed = customerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) back(orderId, `Greška: ${parsed.error.issues[0].message}`);
  const d = parsed.data;
  await db.$transaction([
    db.order.update({
      where: { id: orderId },
      data: { ...d, phone: formatPhone(d.phone), apartment: d.apartment || null, deliveryNote: d.deliveryNote || null },
    }),
    db.orderEvent.create({ data: { orderId, type: "edit", message: "Podaci kupca/dostave su izmenjeni.", adminUserId: admin.id } }),
  ]);
  back(orderId, "Podaci su sačuvani.");
}

export async function saveInternalNote(orderId: string, fd: FormData) {
  const admin = await requireAdmin();
  const note = z.string().trim().max(5000).parse(fd.get("internalNote") ?? "");
  await db.$transaction([
    db.order.update({ where: { id: orderId }, data: { internalNote: note || null } }),
    db.orderEvent.create({ data: { orderId, type: "note", message: "Interna napomena je ažurirana.", adminUserId: admin.id } }),
  ]);
  back(orderId, "Napomena je sačuvana.");
}

export async function resendOrderEmail(orderId: string, fd: FormData) {
  await requireAdmin();
  const tpl = z.enum(["orderConfirmation", "orderProcessing", "orderShipped", "orderCancelled"]).parse(fd.get("template"));
  const r = await sendOrderEmail(orderId, tpl);
  back(orderId, r.sent ? "Email je poslat." : r.reason === "not_configured" ? "Email NIJE poslat — email nije podešen (Podešavanja → Integracije)." : r.reason === "disabled" ? "Slanje emaila kupcima je isključeno u podešavanjima." : "Slanje emaila nije uspelo.");
}
