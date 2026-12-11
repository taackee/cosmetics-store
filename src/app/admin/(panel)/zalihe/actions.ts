"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

const schema = z.object({
  mode: z.enum(["add", "remove", "set"]),
  amount: z.preprocess((v) => parseInt(String(v), 10), z.number().int().min(0).max(1_000_000)),
  reason: z.enum(["RESTOCK", "ADJUSTMENT", "CORRECTION", "RETURN"]),
  note: z.string().trim().max(300).optional(),
});

export async function adjustStock(variantId: string, fd: FormData) {
  const admin = await requireAdmin("STAFF");
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) redirect(`/admin/zalihe?msg=${encodeURIComponent("Greška: neispravna količina.")}`);
  const { mode, amount, reason, note } = parsed.data;

  await db.$transaction(async (tx) => {
    const v = await tx.productVariant.findUniqueOrThrow({ where: { id: variantId } });
    const next = mode === "add" ? v.stock + amount : mode === "remove" ? Math.max(0, v.stock - amount) : amount;
    if (next === v.stock) return;
    await tx.productVariant.update({ where: { id: variantId }, data: { stock: next } });
    await tx.stockMovement.create({ data: { variantId, change: next - v.stock, stockAfter: next, reason, note: note || null, adminUserId: admin.id } });
  });
  revalidatePath("/", "layout");
  redirect(`/admin/zalihe?msg=${encodeURIComponent("Zaliha je ažurirana.")}#v-${variantId}`);
}
