import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/catalog";
import { CatalogView } from "@/components/store/Catalog";

export const metadata: Metadata = { title: "Prodavnica", description: "Svi proizvodi za negu tela — pilinzi, losioni i mistovi." };

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const { sort } = await searchParams;
  const [products, categories] = await Promise.all([getProducts({ sort }), getCategories()]);
  return (
    <CatalogView
      eyebrow="Prodavnica"
      title="Cela kolekcija"
      description="Sve što vam je potrebno za ritual nege — od pilinga do poslednjeg dodira mista."
      products={products}
      categories={categories}
      sort={sort}
    />
  );
}
