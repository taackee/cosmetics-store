import "server-only";
import type { Coupon, Prisma } from "@prisma/client";
import { db } from "./db";
import type { Settings } from "./settings-defaults";
import { mediaUrl } from "./storage";
import { formatPrice } from "./format";

type VariantLike = { price: number | null; salePrice: number | null };
type ProductLike = { price: number; salePrice: number | null };

/** Price a customer pays for a variant (sale price wins when lower). */
export function effectivePrice(product: ProductLike, variant?: VariantLike | null) {
  const regular = variant?.price ?? product.price;
  const sale = variant?.price != null ? variant.salePrice : (variant?.salePrice ?? product.salePrice);
  const current = sale != null && sale > 0 && sale < regular ? sale : regular;
  return { regular, current, onSale: current < regular };
}

export function shippingFor(subtotalAfterDiscount: number, s: Settings) {
  if (subtotalAfterDiscount <= 0) return 0;
  if (s.shipping.freeThreshold > 0 && subtotalAfterDiscount >= s.shipping.freeThreshold) return 0;
  return s.shipping.fee;
}

export function couponProblem(c: Coupon | null, subtotal: number, now = new Date()): string | null {
  if (!c || !c.active) return "Kupon nije važeći.";
  if (c.startsAt && c.startsAt > now) return "Kupon još nije aktivan.";
  if (c.expiresAt && c.expiresAt < now) return "Kupon je istekao.";
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return "Kupon je iskorišćen maksimalan broj puta.";
  if (subtotal < c.minOrder) return `Kupon važi za porudžbine od najmanje ${formatPrice(c.minOrder)}.`;
  return null;
}

export function couponDiscount(c: Coupon, subtotal: number) {
  const d = c.type === "PERCENT" ? Math.round((subtotal * Math.min(100, c.value)) / 100) : c.value;
  return Math.max(0, Math.min(d, subtotal));
}

export const cartVariantInclude = {
  product: {
    include: {
      images: { orderBy: { position: "asc" }, take: 1, include: { media: { select: { id: true, externalUrl: true } } } },
      category: true,
      _count: { select: { variants: true } },
    },
  },
} satisfies Prisma.ProductVariantInclude;

export type PricedLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string | null;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  unitCost: number | null;
  regularPrice: number;
  quantity: number;
  lineTotal: number;
  stock: number;
  available: boolean;
  problem?: string;
};

/** Prices a cart against the database — the client never decides prices. */
export async function priceCart(items: { variantId: string; quantity: number }[], s: Settings, couponCode?: string) {
  const merged = new Map<string, number>();
  for (const i of items) merged.set(i.variantId, Math.min(99, (merged.get(i.variantId) ?? 0) + i.quantity));
  const variants = await db.productVariant.findMany({
    where: { id: { in: [...merged.keys()] } },
    include: cartVariantInclude,
  });

  const lines: PricedLine[] = [];
  for (const [variantId, quantity] of merged) {
    const v = variants.find((x) => x.id === variantId);
    if (!v) continue;
    const p = v.product;
    const { current, regular } = effectivePrice(p, v);
    const available = p.status === "ACTIVE" && v.active;
    let problem: string | undefined;
    if (!available) problem = "Proizvod trenutno nije dostupan.";
    else if (v.stock <= 0) problem = "Nema na stanju.";
    else if (v.stock < quantity) problem = `Na stanju je samo ${v.stock} kom.`;
    const img = p.images[0];
    lines.push({
      variantId,
      productId: p.id,
      slug: p.slug,
      name: p.name,
      variantName: p._count.variants <= 1 ? null : v.name,
      sku: v.sku,
      imageUrl: img ? mediaUrl(img.media) : null,
      unitPrice: current,
      unitCost: p.costPrice,
      regularPrice: regular,
      quantity,
      lineTotal: current * quantity,
      stock: v.stock,
      available,
      problem,
    });
  }

  const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
  let discount = 0;
  let coupon: Coupon | null = null;
  let couponError: string | null = null;
  if (couponCode) {
    coupon = await db.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });
    couponError = couponProblem(coupon, subtotal);
    if (!couponError && coupon) discount = couponDiscount(coupon, subtotal);
    else coupon = null;
  }
  const shippingFee = shippingFor(subtotal - discount, s);
  const total = subtotal - discount + shippingFee;
  const vatAmount = s.tax.vatEnabled ? Math.round((total * s.tax.vatRate) / (100 + s.tax.vatRate)) : 0;
  return {
    lines,
    subtotal,
    discount,
    coupon,
    couponError,
    shippingFee,
    total,
    vatAmount,
    freeShippingRemaining: s.shipping.freeThreshold > 0 ? Math.max(0, s.shipping.freeThreshold - (subtotal - discount)) : 0,
    hasProblems: lines.some((l) => l.problem),
  };
}
