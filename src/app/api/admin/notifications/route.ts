import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";

export async function GET() {
  if (!(await getCurrentAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [items, unread] = await Promise.all([
    db.adminNotification.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    db.adminNotification.count({ where: { read: false } }),
  ]);
  return NextResponse.json({ items, unread });
}

const body = z.union([z.object({ all: z.literal(true) }), z.object({ id: z.string().max(40) })]);

export async function POST(req: Request) {
  if (!(await getCurrentAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  if ("all" in parsed.data) await db.adminNotification.updateMany({ where: { read: false }, data: { read: true } });
  else await db.adminNotification.update({ where: { id: parsed.data.id }, data: { read: true } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
