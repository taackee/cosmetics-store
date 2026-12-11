import "server-only";
import { randomBytes, randomInt } from "crypto";
import { Prisma, type OrderStatus, type PaymentStatus } from "@prisma/client";
import { db } from "./db";
import { priceCart } from "./pricing";
import { getSettings } from "./settings";
import { getProvider } from "./payments";
import type { CheckoutInput } from "./validation";
import { formatPhone, formatPrice, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "./format";

export class CheckoutError extends Error {}

function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `${ymd}-${randomInt(1000, 9999)}`;
}

/**
 * Creates an order end-to-end inside one DB transaction:
 * prices are recalculated server-side, stock is decremented atomically
 * (never below zero), coupon usage is counted, customer is upserted.
 * The idempotency key makes double submits return the same order.
 */
export async function createOrder(input: CheckoutInput) {
  const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) return existing;

  const s = await getSettings();
  if (!s.store.open) throw new CheckoutError(s.store.closedMessage);

  const provider = getProvider(input.paymentMethod);
  if (!provider.isEnabled(s) || !provider.isConfigured()) {
    throw new CheckoutError("Izabrani način plaćanja trenutno nije dostupan.");
  }

  const cart = await priceCart(input.items, s, input.couponCode || undefined);
  if (!cart.lines.length) throw new CheckoutError("Korpa je prazna.");
  const bad = cart.lines.find((l) => l.problem);
  if (bad) throw new CheckoutError(`${bad.name}: ${bad.problem}`);
  if (input.couponCode && cart.couponError) throw new CheckoutError(cart.couponError);

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.$transaction(async (tx) => {
        // 1. Reserve stock atomically.
        for (const line of cart.lines) {
          const res = await tx.productVariant.updateMany({
            where: { id: line.variantId, stock: { gte: line.quantity } },
            data: { stock: { decrement: line.quantity } },
          });
          if (res.count === 0) throw new CheckoutError(`${line.name}: nema dovoljno na stanju.`);
        }

        // 2. Coupon usage (respecting the limit under concurrency).
        if (cart.coupon) {
          const c = cart.coupon;
          const res = await tx.coupon.updateMany({
            where: { id: c.id, active: true, ...(c.usageLimit != null ? { usedCount: { lt: c.usageLimit } } : {}) },
            data: { usedCount: { increment: 1 } },
          });
          if (res.count === 0) throw new CheckoutError("Kupon više nije važeći.");
        }

        // 3. Customer (guest checkout — identified by email).
        const phone = formatPhone(input.phone);
        const customer = await tx.customer.upsert({
          where: { email: input.email },
          create: { email: input.email, firstName: input.firstName, lastName: input.lastName, phone },
          update: { firstName: input.firstName, lastName: input.lastName, phone },
        });

        // 4. Order with price snapshot.
        const order = await tx.order.create({
          data: {
            number: orderNumber(),
            accessToken: randomBytes(24).toString("base64url"),
            idempotencyKey: input.idempotencyKey,
            customerId: customer.id,
            firstName: input.firstName,
            lastName: input.lastName,
            phone,
            email: input.email,
            city: input.city,
            street: input.street,
            streetNumber: input.streetNumber,
            apartment: input.apartment || null,
            postalCode: input.postalCode,
            deliveryNote: input.deliveryNote || null,
            subtotal: cart.subtotal,
            discount: cart.discount,
            shippingFee: cart.shippingFee,
            total: cart.total,
            vatAmount: cart.vatAmount,
            couponCode: cart.coupon?.code ?? null,
            paymentMethod: input.paymentMethod,
            items: {
              create: cart.lines.map((l) => ({
                productId: l.productId,
                variantId: l.variantId,
                productName: l.name,
                variantName: l.variantName,
                sku: l.sku,
                unitPrice: l.unitPrice,
                unitCost: l.unitCost,
                quantity: l.quantity,
                lineTotal: l.lineTotal,
              })),
            },
            events: { create: { type: "created", message: "Porudžbina kreirana putem sajta." } },
          },
        });

        // 5. Inventory history.
        for (const line of cart.lines) {
          const v = await tx.productVariant.findUniqueOrThrow({ where: { id: line.variantId }, select: { stock: true } });
          await tx.stockMovement.create({
            data: { variantId: line.variantId, change: -line.quantity, stockAfter: v.stock, reason: "ORDER", orderId: order.id, note: `Porudžbina #${order.number}` },
          });
        }

        // 6. Admin notification.
        await tx.adminNotification.create({
          data: {
            type: "new_order",
            title: `Nova porudžbina #${order.number}`,
            body: `${order.firstName} ${order.lastName} — ${formatPrice(order.total)}`,
            link: `/admin/porudzbine/${order.id}`,
          },
        });
        return order;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        const target = String((e.meta as { target?: unknown })?.target ?? "");
        if (target.includes("idempotencyKey")) {
          const dup = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
          if (dup) return dup;
        }
        if (target.includes("number")) continue; // order number collision → retry
      }
      throw e;
    }
  }
  throw new CheckoutError("Nije moguće kreirati porudžbinu. Pokušajte ponovo.");
}

/** Returns stock to inventory when an order is cancelled/returned (only once). */
export async function restoreStock(orderId: string, reason: "ORDER_CANCELLED" | "RETURN", adminUserId?: string) {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    if (order.stockRestored) return;
    for (const item of order.items) {
      if (!item.variantId) continue;
      const v = await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } }).catch(() => null);
      if (!v) continue;
      await tx.stockMovement.create({
        data: { variantId: v.id, change: item.quantity, stockAfter: v.stock, reason, orderId, adminUserId, note: `Porudžbina #${order.number}` },
      });
    }
    await tx.order.update({ where: { id: orderId }, data: { stockRestored: true } });
  });
}

export function statusChangeMessage(from: OrderStatus, to: OrderStatus) {
  return `Status: ${ORDER_STATUS_LABELS[from]} → ${ORDER_STATUS_LABELS[to]}`;
}
export function paymentChangeMessage(from: PaymentStatus, to: PaymentStatus) {
  return `Plaćanje: ${PAYMENT_STATUS_LABELS[from]} → ${PAYMENT_STATUS_LABELS[to]}`;
}
