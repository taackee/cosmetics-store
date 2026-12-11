import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/catalog";
import { CatalogView } from "@/components/store/Catalog";

export const metadata: Metadata = { title: "Pretraga", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const { q = "", sort } = await searchParams;
  const query = q.trim().slice(0, 80);
  const [products, categories] = await Promise.all([query ? getProducts({ q: query, sort }) : Promise.resolve([]), getCategories()]);
  return (
    <CatalogView
      eyebrow="Pretraga"
      title={query ? `„${query}“` : "Pretraga"}
      description={query ? `Rezultati pretrage za „${query}“` : "Unesite pojam za pretragu putem ikone lupe."}
      products={products}
      categories={categories}
      sort={sort}
    />
  );
}
