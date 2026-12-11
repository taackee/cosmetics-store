import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin, hasRole } from "@/lib/auth";
import { mediaUrl } from "@/lib/storage";
import { Notice, PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { deleteProduct } from "../actions";

export const metadata = { title: "Izmena proizvoda" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const { msg } = await searchParams;
  const [p, categories] = await Promise.all([
    db.product.findUnique({
      where: { id },
      include: { variants: { orderBy: { position: "asc" } }, images: { orderBy: { position: "asc" }, include: { media: { select: { id: true, externalUrl: true } } } } },
    }),
    db.category.findMany({ orderBy: { position: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!p) notFound();

  return (
    <>
      <Link href="/admin/proizvodi" className="text-sm text-stone-500 hover:underline">← Proizvodi</Link>
      <PageHeader
        title={p.name}
        actions={
          hasRole(admin.role, "MANAGER") ? (
            <form action={deleteProduct.bind(null, p.id)}>
              <SubmitButton className="a-btn-danger" confirm="Obrisati proizvod? Ako postoji u porudžbinama, biće arhiviran.">Obriši</SubmitButton>
            </form>
          ) : undefined
        }
      />
      {msg && <div className="mb-4"><Notice tone="success">{msg}</Notice></div>}
      <ProductForm
        key={p.updatedAt.toISOString()}
        categories={categories}
        product={{
          ...p,
          variants: p.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku, price: v.price, salePrice: v.salePrice, stock: v.stock, lowStockAt: v.lowStockAt, active: v.active })),
          images: p.images.map((i) => ({ id: i.id, url: mediaUrl(i.media), alt: i.alt, position: i.position })),
        }}
      />
    </>
  );
}
