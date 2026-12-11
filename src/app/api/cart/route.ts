import { NextResponse } from "next/server";
import { z } from "zod";
import { priceCart } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { cartItemSchema } from "@/lib/validation";

const body = z.object({
  items: z.array(cartItemSchema).max(50),
  couponCode: z.string().trim().max(40).optional(),
});

/** Prices the client's cart with current DB prices/stock. */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Neispravan zahtev." }, { status: 400 });
  const s = await getSettings();
  const cart = await priceCart(parsed.data.items, s, parsed.data.couponCode || undefined);
  return NextResponse.json({
    lines: cart.lines,
    subtotal: cart.subtotal,
    discount: cart.discount,
    couponCode: cart.coupon?.code ?? null,
    couponError: cart.couponError,
    shippingFee: cart.shippingFee,
    total: cart.total,
    vatAmount: cart.vatAmount,
    freeShippingRemaining: cart.freeShippingRemaining,
    hasProblems: cart.hasProblems,
  });
}
