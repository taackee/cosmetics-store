import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "Novi proizvod" };

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { position: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <Link href="/admin/proizvodi" className="text-sm text-stone-500 hover:underline">← Proizvodi</Link>
      <PageHeader title="Novi proizvod" description="Popunite osnovne podatke — sve možete kasnije izmeniti." />
      <ProductForm
        categories={categories}
        product={{
          name: "",
          slug: "",
          sku: "",
          categoryId: categories[0]?.id ?? null,
          shortDescription: "",
          description: "",
          price: null,
          salePrice: null,
          costPrice: null,
          weight: null,
          volume: null,
          ingredients: null,
          fragranceNotes: null,
          usage: null,
          status: "DRAFT",
          featured: false,
          seoTitle: null,
          seoDescription: null,
          position: 0,
          variants: [],
          images: [],
        }}
      />
    </>
  );
}
