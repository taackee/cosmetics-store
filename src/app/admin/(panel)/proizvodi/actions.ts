"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { isFile, storeUpload } from "@/lib/storage";

const money = z.preprocess((v) => (v === "" || v == null ? null : Number(String(v).replace(/[^\d]/g, ""))), z.number().int().min(0).max(10_000_000).nullable());
const opt = z.preprocess((v) => (typeof v === "string" ? v.trim() || null : null), z.string().max(10_000).nullable());

const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Naziv varijante je obavezan.").max(80),
  sku: z.string().trim().min(1, "Šifra varijante je obavezna.").max(60),
  price: z.number().int().min(0).nullable().optional(),
  salePrice: z.number().int().min(0).nullable().optional(),
  stock: z.number().int().min(0, "Zaliha ne može biti negativna.").max(1_000_000),
  lowStockAt: z.number().int().min(0).max(100_000),
  active: z.boolean(),
});

const productSchema = z.object({
  name: z.string().trim().min(2, "Naziv proizvoda je obavezan.").max(160),
  slug: z.string().trim().max(100),
  sku: z.string().trim().min(1, "Šifra (SKU) je obavezna.").max(60),
  categoryId: opt,
  shortDescription: z.string().trim().max(400),
  description: z.string().trim().max(20_000),
  price: money.refine((v) => v != null && v > 0, "Cena je obavezna."),
  salePrice: money,
  costPrice: money,
  weight: opt,
  volume: opt,
  ingredients: opt,
  fragranceNotes: opt,
  usage: opt,
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]),
  featured: z.boolean(),
  seoTitle: opt,
  seoDescription: opt,
  position: z.preprocess((v) => Number(v) || 0, z.number().int()),
  variants: z.array(variantSchema).min(1, "Proizvod mora imati bar jednu varijantu."),
});

export type ProductFormState = { error?: string } | null;

export async function saveProduct(productId: string | null, _: ProductFormState, fd: FormData): Promise<ProductFormState> {
  const admin = await requireAdmin("STAFF");
  let variantsRaw: unknown = [];
  try {
    variantsRaw = JSON.parse(String(fd.get("variants") ?? "[]"));
  } catch {}

  const parsed = productSchema.safeParse({
    name: fd.get("name"),
    slug: fd.get("slug") ?? "",
    sku: fd.get("sku"),
    categoryId: fd.get("categoryId"),
    shortDescription: fd.get("shortDescription") ?? "",
    description: fd.get("description") ?? "",
    price: fd.get("price"),
    salePrice: fd.get("salePrice"),
    costPrice: fd.get("costPrice"),
    weight: fd.get("weight"),
    volume: fd.get("volume"),
    ingredients: fd.get("ingredients"),
    fragranceNotes: fd.get("fragranceNotes"),
    usage: fd.get("usage"),
    status: fd.get("status"),
    featured: fd.get("featured") === "on",
    seoTitle: fd.get("seoTitle"),
    seoDescription: fd.get("seoDescription"),
    position: fd.get("position"),
    variants: variantsRaw,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.salePrice != null && d.salePrice >= d.price!) return { error: "Akcijska cena mora biti manja od redovne cene." };
  const slug = slugify(d.slug || d.name);
  if (!slug) return { error: "Neispravan URL naziv (slug)." };
  const skus = d.variants.map((v) => v.sku.toUpperCase());
  if (new Set(skus).size !== skus.length) return { error: "Šifre varijanti moraju biti jedinstvene." };

  const base = {
    name: d.name,
    slug,
    sku: d.sku.toUpperCase(),
    categoryId: d.categoryId,
    shortDescription: d.shortDescription,
    description: d.description,
    price: d.price!,
    salePrice: d.salePrice,
    costPrice: d.costPrice,
    weight: d.weight,
    volume: d.volume,
    ingredients: d.ingredients,
    fragranceNotes: d.fragranceNotes,
    usage: d.usage,
    status: d.status,
    featured: d.featured,
    seoTitle: d.seoTitle,
    seoDescription: d.seoDescription,
    position: d.position,
  };

  let id = productId;
  try {
    await db.$transaction(async (tx) => {
      if (id) {
        await tx.product.update({ where: { id }, data: { ...base, isSampleData: false } });
      } else {
        const p = await tx.product.create({ data: base });
        id = p.id;
      }
      // Variants
      const existing = await tx.productVariant.findMany({ where: { productId: id! } });
      const keep = new Set(d.variants.filter((v) => v.id).map((v) => v.id));
      for (const ex of existing) if (!keep.has(ex.id)) await tx.productVariant.delete({ where: { id: ex.id } });
      for (const [i, v] of d.variants.entries()) {
        const data = { name: v.name, sku: v.sku.toUpperCase(), price: v.price ?? null, salePrice: v.salePrice ?? null, lowStockAt: v.lowStockAt, active: v.active, position: i };
        const ex = v.id ? existing.find((e) => e.id === v.id) : undefined;
        if (ex) {
          await tx.productVariant.update({ where: { id: ex.id }, data: { ...data, stock: v.stock } });
          if (ex.stock !== v.stock) {
            await tx.stockMovement.create({ data: { variantId: ex.id, change: v.stock - ex.stock, stockAfter: v.stock, reason: "ADJUSTMENT", note: "Izmena u formi proizvoda", adminUserId: admin.id } });
          }
        } else {
          const nv = await tx.productVariant.create({ data: { ...data, productId: id!, stock: v.stock } });
          if (v.stock) await tx.stockMovement.create({ data: { variantId: nv.id, change: v.stock, stockAfter: v.stock, reason: "INITIAL", adminUserId: admin.id } });
        }
      }

      // Images: remove / reorder / alt
      const imgs = await tx.productImage.findMany({ where: { productId: id! } });
      for (const img of imgs) {
        if (fd.get(`img_remove_${img.id}`) === "on") {
          await tx.productImage.delete({ where: { id: img.id } });
          continue;
        }
        await tx.productImage.update({
          where: { id: img.id },
          data: { alt: String(fd.get(`img_alt_${img.id}`) ?? "").slice(0, 200) || null, position: Number(fd.get(`img_pos_${img.id}`)) || 0 },
        });
      }
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const t = String((e.meta as { target?: unknown })?.target ?? "");
      return { error: t.includes("slug") ? "Proizvod sa ovim URL nazivom već postoji." : "Šifra (SKU) već postoji — mora biti jedinstvena." };
    }
    console.error(e);
    return { error: "Čuvanje nije uspelo." };
  }

  // New uploads (outside the transaction — uploads can be slow)
  const files = fd.getAll("images").filter(isFile);
  if (files.length) {
    const maxPos = (await db.productImage.aggregate({ where: { productId: id! }, _max: { position: true } }))._max.position ?? -1;
    let pos = maxPos + 1;
    for (const f of files.slice(0, 12)) {
      try {
        const m = await storeUpload(f, d.name);
        await db.productImage.create({ data: { productId: id!, mediaId: m.id, alt: d.name, position: pos++ } });
      } catch (e) {
        return { error: `Proizvod je sačuvan, ali slika „${f.name}“ nije: ${e instanceof Error ? e.message : "greška"}` };
      }
    }
  }

  revalidatePath("/", "layout");
  redirect(`/admin/proizvodi/${id}?msg=${encodeURIComponent("Proizvod je sačuvan.")}`);
}

export async function deleteProduct(productId: string) {
  await requireAdmin("MANAGER");
  const used = await db.orderItem.count({ where: { productId } });
  if (used > 0) {
    await db.product.update({ where: { id: productId }, data: { status: "ARCHIVED", featured: false } });
    revalidatePath("/", "layout");
    redirect(`/admin/proizvodi?msg=${encodeURIComponent("Proizvod postoji u porudžbinama, pa je arhiviran umesto obrisan.")}`);
  }
  await db.product.delete({ where: { id: productId } });
  revalidatePath("/", "layout");
  redirect(`/admin/proizvodi?msg=${encodeURIComponent("Proizvod je obrisan.")}`);
}

export async function quickToggle(productId: string, field: "featured" | "status", fd: FormData) {
  await requireAdmin("STAFF");
  if (field === "featured") {
    const p = await db.product.findUniqueOrThrow({ where: { id: productId } });
    await db.product.update({ where: { id: productId }, data: { featured: !p.featured } });
  } else {
    const status = z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]).parse(fd.get("status"));
    await db.product.update({ where: { id: productId }, data: { status } });
  }
  revalidatePath("/", "layout");
}

// ── Categories ──
const catSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().max(80),
  description: z.string().trim().max(1000),
  position: z.preprocess((v) => Number(v) || 0, z.number().int()),
  active: z.boolean(),
  seoTitle: opt,
  seoDescription: opt,
});

export async function saveCategory(categoryId: string | null, fd: FormData) {
  await requireAdmin("MANAGER");
  const parsed = catSchema.safeParse({
    name: fd.get("name"),
    slug: fd.get("slug") ?? "",
    description: fd.get("description") ?? "",
    position: fd.get("position"),
    active: fd.get("active") === "on",
    seoTitle: fd.get("seoTitle"),
    seoDescription: fd.get("seoDescription"),
  });
  if (!parsed.success) redirect(`/admin/kategorije?msg=${encodeURIComponent("Greška: " + parsed.error.issues[0].message)}`);
  const data = { ...parsed.data, slug: slugify(parsed.data.slug || parsed.data.name) };
  try {
    if (categoryId) await db.category.update({ where: { id: categoryId }, data });
    else await db.category.create({ data });
  } catch {
    redirect(`/admin/kategorije?msg=${encodeURIComponent("Greška: kategorija sa tim URL nazivom već postoji.")}`);
  }
  revalidatePath("/", "layout");
  redirect(`/admin/kategorije?msg=${encodeURIComponent("Kategorija je sačuvana.")}`);
}

export async function deleteCategory(categoryId: string) {
  await requireAdmin("MANAGER");
  await db.category.delete({ where: { id: categoryId } });
  revalidatePath("/", "layout");
  redirect(`/admin/kategorije?msg=${encodeURIComponent("Kategorija je obrisana. Proizvodi iz nje su ostali bez kategorije.")}`);
}
