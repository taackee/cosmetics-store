import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatPrice, PRODUCT_STATUS_LABELS } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import { EmptyState, Notice, PageHeader } from "@/components/admin/ui";
import { quickToggle } from "./actions";

export const metadata = { title: "Proizvodi" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; cat?: string; msg?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const where: Prisma.ProductWhereInput = {};
  if (sp.q) where.OR = [{ name: { contains: sp.q, mode: "insensitive" } }, { sku: { contains: sp.q, mode: "insensitive" } }];
  if (sp.status && sp.status in PRODUCT_STATUS_LABELS) where.status = sp.status as never;
  if (sp.cat) where.categoryId = sp.cat;
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where,
      include: { category: true, variants: true, images: { orderBy: { position: "asc" }, take: 1, include: { media: { select: { id: true, externalUrl: true } } } } },
      orderBy: [{ status: "asc" }, { position: "asc" }, { createdAt: "desc" }],
    }),
    db.category.findMany({ orderBy: { position: "asc" } }),
  ]);

  return (
    <>
      <PageHeader title="Proizvodi" description={`${products.length} proizvoda`} actions={<Link href="/admin/proizvodi/novi" className="a-btn-primary">+ Novi proizvod</Link>} />
      {sp.msg && <div className="mb-4"><Notice tone="success">{sp.msg}</Notice></div>}
      <form className="a-card mb-4 flex flex-wrap gap-3 p-4" action="/admin/proizvodi">
        <input name="q" defaultValue={sp.q} placeholder="Naziv ili šifra" className="a-input max-w-xs" aria-label="Pretraga" />
        <select name="status" defaultValue={sp.status ?? ""} className="a-input w-auto" aria-label="Status">
          <option value="">Svi statusi</option>
          {Object.entries(PRODUCT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="cat" defaultValue={sp.cat ?? ""} className="a-input w-auto" aria-label="Kategorija">
          <option value="">Sve kategorije</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="a-btn-secondary">Filtriraj</button>
      </form>

      <div className="a-card overflow-hidden">
        {products.length === 0 ? (
          <EmptyState title="Nema proizvoda" text="Dodajte prvi proizvod u prodavnicu." action={<Link href="/admin/proizvodi/novi" className="a-btn-primary">+ Novi proizvod</Link>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr><th /><th>Proizvod</th><th>Kategorija</th><th className="text-right">Cena</th><th className="text-right">Zaliha</th><th>Status</th><th>Istaknut</th></tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const stock = p.variants.reduce((a, v) => a + v.stock, 0);
                  const img = p.images[0];
                  return (
                    <tr key={p.id} className="hover:bg-stone-50">
                      <td className="w-14">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={mediaUrl(img.media)} alt="" className="h-12 w-10 rounded object-cover" />
                        ) : (
                          <div className="ph-pattern h-12 w-10 rounded" />
                        )}
                      </td>
                      <td>
                        <Link href={`/admin/proizvodi/${p.id}`} className="font-medium hover:underline">{p.name}</Link>
                        <p className="text-xs text-stone-500">{p.sku}{p.variants.length > 1 && ` · ${p.variants.length} varijante`}{p.isSampleData && <span className="ml-1 badge bg-amber-100 text-amber-800">primer</span>}</p>
                      </td>
                      <td>{p.category?.name ?? "—"}</td>
                      <td className="text-right tabular-nums">
                        {p.salePrice ? <><span className="text-stone-400 line-through">{formatPrice(p.price)}</span><br />{formatPrice(p.salePrice)}</> : formatPrice(p.price)}
                      </td>
                      <td className={`text-right tabular-nums ${stock <= 0 ? "text-rose-700" : stock <= 5 ? "text-amber-700" : ""}`}>{stock}</td>
                      <td>
                        <form action={quickToggle.bind(null, p.id, "status")}>
                          <select name="status" defaultValue={p.status} className="a-input w-auto py-1 text-xs" aria-label="Status" data-autosubmit>
                            {Object.entries(PRODUCT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                          <button className="ml-1 text-xs text-stone-500 hover:underline">OK</button>
                        </form>
                      </td>
                      <td>
                        <form action={quickToggle.bind(null, p.id, "featured")}>
                          <button className={`badge ${p.featured ? "bg-champagne-300/60 text-cocoa-700" : "bg-stone-100 text-stone-500"}`} title="Promeni">
                            {p.featured ? "★ Da" : "Ne"}
                          </button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
