import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Notice, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { deleteCategory, saveCategory } from "../proizvodi/actions";

export const metadata = { title: "Kategorije" };

type Cat = { id?: string; name: string; slug: string; description: string | null; position: number; active: boolean; seoTitle: string | null; seoDescription: string | null };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireAdmin("MANAGER");
  const { msg } = await searchParams;
  const cats = await db.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <>
      <PageHeader title="Kategorije" description="Kategorije se prikazuju u navigaciji, na početnoj strani i u prodavnici." />
      {msg && <div className="mb-4"><Notice tone={msg.startsWith("Greška") ? "error" : "success"}>{msg}</Notice></div>}
      <div className="space-y-4">
        {cats.map((c) => (
          <details key={c.id} className="a-card p-4">
            <summary className="flex cursor-pointer items-center justify-between">
              <span className="font-medium">{c.name} <span className="text-sm font-normal text-stone-500">· /kategorija/{c.slug} · {c._count.products} proizvoda {!c.active && "· skrivena"}</span></span>
              <span className="text-xs text-stone-500">Izmeni</span>
            </summary>
            <CategoryForm c={c} />
            <form action={deleteCategory.bind(null, c.id)} className="mt-3 border-t border-stone-100 pt-3">
              <SubmitButton className="a-btn-danger py-1 text-xs" confirm="Obrisati kategoriju? Proizvodi ostaju, ali bez kategorije.">Obriši kategoriju</SubmitButton>
            </form>
          </details>
        ))}
        <div className="a-card p-4">
          <p className="font-medium">Nova kategorija</p>
          <CategoryForm c={{ name: "", slug: "", description: "", position: cats.length + 1, active: true, seoTitle: null, seoDescription: null }} />
        </div>
      </div>
    </>
  );
}

function CategoryForm({ c }: { c: Cat }) {
  return (
    <form action={saveCategory.bind(null, c.id ?? null)} className="mt-4 grid gap-3 sm:grid-cols-2">
      <div><label className="a-label">Naziv</label><input name="name" defaultValue={c.name} required className="a-input" /></div>
      <div><label className="a-label">URL naziv (slug)</label><input name="slug" defaultValue={c.slug} className="a-input" placeholder="automatski iz naziva" /></div>
      <div className="sm:col-span-2"><label className="a-label">Opis</label><textarea name="description" defaultValue={c.description ?? ""} rows={2} className="a-input" /></div>
      <div><label className="a-label">SEO naslov</label><input name="seoTitle" defaultValue={c.seoTitle ?? ""} className="a-input" /></div>
      <div><label className="a-label">SEO opis</label><input name="seoDescription" defaultValue={c.seoDescription ?? ""} className="a-input" /></div>
      <div><label className="a-label">Redosled</label><input name="position" type="number" defaultValue={c.position} className="a-input" /></div>
      <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" name="active" defaultChecked={c.active} /> Vidljiva na sajtu</label>
      <div><SubmitButton>Sačuvaj</SubmitButton></div>
    </form>
  );
}
