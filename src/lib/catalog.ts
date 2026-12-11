import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { effectivePrice } from "./pricing";
import { mediaUrl } from "./storage";

export const productCardInclude = {
  category: true,
  images: { orderBy: { position: "asc" }, include: { media: { select: { id: true, externalUrl: true } } } },
  variants: { where: { active: true }, orderBy: { position: "asc" } },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof productCardInclude }>;

export type CardVariant = { id: string; name: string; price: number; regularPrice: number; stock: number };
export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  categoryName: string | null;
  categorySlug: string | null;
  imageUrl: string | null;
  images: { url: string; alt: string }[];
  price: number;
  regularPrice: number;
  onSale: boolean;
  inStock: boolean;
  isSampleData: boolean;
  variants: CardVariant[];
};

export function toCard(p: ProductWithRelations): ProductCardData {
  const variants: CardVariant[] = p.variants.map((v) => {
    const pr = effectivePrice(p, v);
    return { id: v.id, name: v.name, price: pr.current, regularPrice: pr.regular, stock: v.stock };
  });
  const base = variants[0] ?? { price: effectivePrice(p).current, regularPrice: effectivePrice(p).regular };
  const images = p.images.map((i) => ({ url: mediaUrl(i.media), alt: i.alt || p.name }));
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    categoryName: p.category?.name ?? null,
    categorySlug: p.category?.slug ?? null,
    imageUrl: images[0]?.url ?? null,
    images,
    price: base.price,
    regularPrice: base.regularPrice,
    onSale: base.price < base.regularPrice,
    inStock: variants.some((v) => v.stock > 0),
    isSampleData: p.isSampleData,
    variants,
  };
}

export async function getProducts(opts: { categorySlug?: string; featured?: boolean; q?: string; sort?: string; take?: number } = {}) {
  const where: Prisma.ProductWhereInput = { status: "ACTIVE" };
  if (opts.categorySlug) where.category = { slug: opts.categorySlug, active: true };
  if (opts.featured) where.featured = true;
  if (opts.q) {
    where.OR = [
      { name: { contains: opts.q, mode: "insensitive" } },
      { shortDescription: { contains: opts.q, mode: "insensitive" } },
      { fragranceNotes: { contains: opts.q, mode: "insensitive" } },
      { category: { name: { contains: opts.q, mode: "insensitive" } } },
    ];
  }
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    opts.sort === "price-asc"
      ? [{ price: "asc" }]
      : opts.sort === "price-desc"
        ? [{ price: "desc" }]
        : opts.sort === "new"
          ? [{ createdAt: "desc" }]
          : [{ featured: "desc" }, { position: "asc" }, { createdAt: "desc" }];
  const rows = await db.product.findMany({ where, include: productCardInclude, orderBy, take: opts.take });
  return rows.map(toCard);
}

export async function getProductBySlug(slug: string, allowDraft = false) {
  const p = await db.product.findUnique({ where: { slug }, include: productCardInclude });
  if (!p) return null;
  if (!allowDraft && p.status !== "ACTIVE") return null;
  return { raw: p, card: toCard(p) };
}

export async function getCategories() {
  return db.category.findMany({ where: { active: true }, orderBy: { position: "asc" } });
}
