import type { OrderStatus, PaymentMethod, PaymentStatus, ProductStatus } from "@prisma/client";

const rsd = new Intl.NumberFormat("sr-Latn-RS", { maximumFractionDigits: 0 });

/** Formats an integer RSD amount, e.g. 2490 → "2.490 RSD" */
export function formatPrice(amount: number, currency = "RSD") {
  return `${rsd.format(Math.round(amount))} ${currency}`;
}

export function formatDate(d: Date | string, withTime = false) {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("sr-Latn-RS", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Europe/Belgrade",
  }).format(date);
}

/** Normalises Serbian phone numbers to +381 format for display. */
export function formatPhone(raw: string) {
  const digits = raw.replace(/[^\d+]/g, "");
  let n = digits;
  if (n.startsWith("00381")) n = "+381" + n.slice(5);
  else if (n.startsWith("0")) n = "+381" + n.slice(1);
  else if (n.startsWith("381")) n = "+" + n;
  if (!n.startsWith("+381")) return raw.trim();
  const rest = n.slice(4);
  // +381 6X XXX XXXX
  return `+381 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5)}`.trim();
}

export function slugify(input: string) {
  const map: Record<string, string> = { č: "c", ć: "c", ž: "z", š: "s", đ: "dj", Č: "c", Ć: "c", Ž: "z", Š: "s", Đ: "dj" };
  return input
    .replace(/[čćžšđČĆŽŠĐ]/g, (c) => map[c] ?? c)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Nova porudžbina",
  CONFIRMED: "Potvrđena",
  PROCESSING: "U pripremi",
  SHIPPED: "Poslata",
  DELIVERED: "Isporučena",
  CANCELLED: "Otkazana",
  RETURNED: "Vraćena",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Čeka uplatu",
  PAID: "Plaćeno",
  PARTIALLY_PAID: "Delimično plaćeno",
  FAILED: "Odbijeno",
  REFUNDED: "Refundirano",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  COD: "Pouzećem",
  BANK_TRANSFER: "Uplata na račun",
  CARD: "Platna kartica",
};

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  ACTIVE: "Aktivan",
  DRAFT: "Nacrt",
  ARCHIVED: "Arhiviran",
};

export const ORDER_STATUS_TONE: Record<OrderStatus, string> = {
  NEW: "bg-blush-200 text-cocoa-600",
  CONFIRMED: "bg-cream-300 text-cocoa-600",
  PROCESSING: "bg-amber-100 text-amber-900",
  SHIPPED: "bg-sky-100 text-sky-900",
  DELIVERED: "bg-emerald-100 text-emerald-900",
  CANCELLED: "bg-stone-200 text-stone-700",
  RETURNED: "bg-rose-100 text-rose-900",
};

export const PAYMENT_STATUS_TONE: Record<PaymentStatus, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  PAID: "bg-emerald-100 text-emerald-900",
  PARTIALLY_PAID: "bg-sky-100 text-sky-900",
  FAILED: "bg-rose-100 text-rose-900",
  REFUNDED: "bg-stone-200 text-stone-700",
};
