import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCategories, getProducts } from "@/lib/catalog";
import { CatalogView } from "@/components/store/Catalog";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = await db.category.findUnique({ where: { slug } });
  if (!c) return {};
  return { title: c.seoTitle || c.name, description: c.seoDescription || c.description || undefined };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { sort } = await searchParams;
  const category = await db.category.findUnique({ where: { slug } });
  if (!category || !category.active) notFound();
  const [products, categories] = await Promise.all([getProducts({ categorySlug: slug, sort }), getCategories()]);
  return (
    <CatalogView
      eyebrow="Kategorija"
      title={category.name}
      description={category.description}
      products={products}
      categories={categories}
      activeSlug={slug}
      sort={sort}
    />
  );
}
