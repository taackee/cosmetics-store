import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const schema = z.object({
  type: z.enum(["page_view", "product_view", "add_to_cart", "checkout_start", "purchase"]),
  sessionId: z.string().min(1).max(64),
  productId: z.string().max(40).optional(),
  orderId: z.string().max(40).optional(),
});

/** First-party, anonymous funnel events used for conversion analytics. */
export async function POST(req: Request) {
  const raw = await req.text().catch(() => "");
  if (raw.length > 1000) return new NextResponse(null, { status: 413 });
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {}
  const parsed = schema.safeParse(json);
  if (!parsed.success) return new NextResponse(null, { status: 204 });
  if (/bot|crawl|spider|slurp/i.test(req.headers.get("user-agent") ?? "")) return new NextResponse(null, { status: 204 });
  await db.analyticsEvent.create({ data: parsed.data }).catch(() => null);
  return new NextResponse(null, { status: 204 });
}
