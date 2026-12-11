"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { saveProduct, type ProductFormState } from "@/app/admin/(panel)/proizvodi/actions";

type Variant = { id?: string; name: string; sku: string; price: number | null; salePrice: number | null; stock: number; lowStockAt: number; active: boolean };
type Img = { id: string; url: string; alt: string | null; position: number };
export type ProductFormData = {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  categoryId: string | null;
  shortDescription: string;
  description: string;
  price: number | null;
  salePrice: number | null;
  costPrice: number | null;
  weight: string | null;
  volume: string | null;
  ingredients: string | null;
  fragranceNotes: string | null;
  usage: string | null;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  featured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  position: number;
  isSampleData?: boolean;
  variants: Variant[];
  images: Img[];
};

export function ProductForm({ product, categories }: { product: ProductFormData; categories: { id: string; name: string }[] }) {
  const action = saveProduct.bind(null, product.id ?? null);
  const [state, formAction, pending] = useActionState<ProductFormState, FormData>(action, null);
  const [variants, setVariants] = useState<Variant[]>(product.variants.length ? product.variants : [{ name: "Standard", sku: product.sku ? `${product.sku}-STD` : "", price: null, salePrice: null, stock: 0, lowStockAt: 5, active: true }]);
  const [previews, setPreviews] = useState<string[]>([]);

  const upd = (i: number, patch: Partial<Variant>) => setVariants((vs) => vs.map((v, k) => (k === i ? { ...v, ...patch } : v)));
  const num = (s: string) => (s.trim() === "" ? null : Math.max(0, parseInt(s.replace(/\D/g, ""), 10) || 0));

  return (
    <form
      // onSubmit (instead of action=) so fields are not reset when validation fails
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="grid gap-6 lg:grid-cols-3"
    >
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />
      <div className="space-y-6 lg:col-span-2">
        {state?.error && <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{state.error}</p>}
        {product.isSampleData && <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Ovo je primer-proizvod. Kada sačuvate izmene, oznaka „primer“ se uklanja.</p>}

        <section className="a-card space-y-4 p-5">
          <h2 className="font-medium">Osnovni podaci</h2>
          <Field label="Naziv proizvoda" name="name" defaultValue={product.name} required />
          <Field label="Kratak opis" name="shortDescription" defaultValue={product.shortDescription} textarea rows={2} help="Prikazuje se na kartici proizvoda i ispod naziva." />
          <Field label="Pun opis" name="description" defaultValue={product.description} textarea rows={6} help="Prazan red = novi pasus." />
        </section>

        <section className="a-card space-y-4 p-5">
          <h2 className="font-medium">Fotografije</h2>
          {product.images.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {product.images.map((img) => (
                <div key={img.id} className="rounded-lg border border-stone-200 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.alt ?? ""} className="aspect-square w-full rounded object-cover" />
                  <input name={`img_alt_${img.id}`} defaultValue={img.alt ?? ""} placeholder="Opis slike (alt)" className="a-input mt-2 py-1 text-xs" />
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                    <label className="flex items-center gap-1">Redosled <input name={`img_pos_${img.id}`} type="number" defaultValue={img.position} className="a-input w-14 py-0.5 text-xs" /></label>
                    <label className="flex items-center gap-1 text-rose-700"><input type="checkbox" name={`img_remove_${img.id}`} /> Ukloni</label>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div>
            <label className="a-label" htmlFor="images">Dodaj fotografije</label>
            <input
              id="images"
              name="images"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2 file:text-sm"
              onChange={(e) => setPreviews(Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)))}
            />
            <p className="a-help">JPG, PNG, WEBP ili AVIF, do 5 MB po slici. Preporučen format 4:5 (npr. 1600×2000 px). Prva slika je glavna.</p>
            {previews.length > 0 && (
              <div className="mt-3 flex gap-2">
                {previews.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p} src={p} alt="" className="h-20 w-16 rounded object-cover" />
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="a-card space-y-4 p-5">
          <h2 className="font-medium">Cena</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Redovna cena (RSD)" name="price" defaultValue={product.price ?? ""} inputMode="numeric" required />
            <Field label="Akcijska cena (RSD)" name="salePrice" defaultValue={product.salePrice ?? ""} inputMode="numeric" help="Ostavite prazno ako nema akcije." />
            <Field label="Nabavna cena (RSD)" name="costPrice" defaultValue={product.costPrice ?? ""} inputMode="numeric" help="Opciono — samo za procenu profita. Kupci je ne vide." />
          </div>
        </section>

        <section className="a-card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Varijante i zalihe</h2>
            <button
              type="button"
              className="a-btn-secondary py-1 text-xs"
              onClick={() => setVariants((v) => [...v, { name: "", sku: "", price: null, salePrice: null, stock: 0, lowStockAt: 5, active: true }])}
            >
              + Dodaj varijantu
            </button>
          </div>
          <p className="a-help -mt-2">Npr. različite zapremine. Ako proizvod nema varijante, ostavite jednu („Standard“). Cena varijante je opciona — ako je prazna, važi cena proizvoda.</p>
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr><th>Naziv</th><th>Šifra</th><th>Cena</th><th>Akcija</th><th>Zaliha</th><th>Upozorenje ispod</th><th>Aktivna</th><th /></tr>
              </thead>
              <tbody>
                {variants.map((v, i) => (
                  <tr key={i}>
                    <td><input value={v.name} onChange={(e) => upd(i, { name: e.target.value })} className="a-input min-w-28" aria-label="Naziv varijante" /></td>
                    <td><input value={v.sku} onChange={(e) => upd(i, { sku: e.target.value.toUpperCase() })} className="a-input min-w-28" aria-label="Šifra varijante" /></td>
                    <td><input value={v.price ?? ""} onChange={(e) => upd(i, { price: num(e.target.value) })} inputMode="numeric" className="a-input w-24" aria-label="Cena varijante" /></td>
                    <td><input value={v.salePrice ?? ""} onChange={(e) => upd(i, { salePrice: num(e.target.value) })} inputMode="numeric" className="a-input w-24" aria-label="Akcijska cena varijante" /></td>
                    <td><input type="number" min={0} value={v.stock} onChange={(e) => upd(i, { stock: Math.max(0, parseInt(e.target.value) || 0) })} className="a-input w-20" aria-label="Zaliha" /></td>
                    <td><input type="number" min={0} value={v.lowStockAt} onChange={(e) => upd(i, { lowStockAt: Math.max(0, parseInt(e.target.value) || 0) })} className="a-input w-20" aria-label="Prag niske zalihe" /></td>
                    <td className="text-center"><input type="checkbox" checked={v.active} onChange={(e) => upd(i, { active: e.target.checked })} aria-label="Aktivna" /></td>
                    <td>
                      {variants.length > 1 && (
                        <button type="button" className="text-xs text-rose-700 hover:underline" onClick={() => setVariants((vs) => vs.filter((_, k) => k !== i))}>Ukloni</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="a-card space-y-4 p-5">
          <h2 className="font-medium">Detalji proizvoda</h2>
          <p className="a-help -mt-2">Unosite samo proverene podatke. Ne navodite tvrdnje o dejstvu, sertifikate ili rezultate koji nisu potvrđeni.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Zapremina" name="volume" defaultValue={product.volume ?? ""} placeholder="npr. 200 ml" />
            <Field label="Težina" name="weight" defaultValue={product.weight ?? ""} placeholder="npr. 250 g" />
          </div>
          <Field label="Mirisne note" name="fragranceNotes" defaultValue={product.fragranceNotes ?? ""} textarea rows={2} />
          <Field label="Sastojci" name="ingredients" defaultValue={product.ingredients ?? ""} textarea rows={4} />
          <Field label="Način upotrebe" name="usage" defaultValue={product.usage ?? ""} textarea rows={3} />
        </section>

        <section className="a-card space-y-4 p-5">
          <h2 className="font-medium">SEO (pretraživači)</h2>
          <Field label="URL naziv (slug)" name="slug" defaultValue={product.slug} help="Ostavite prazno da se napravi automatski iz naziva." />
          <Field label="SEO naslov" name="seoTitle" defaultValue={product.seoTitle ?? ""} />
          <Field label="SEO opis" name="seoDescription" defaultValue={product.seoDescription ?? ""} textarea rows={2} />
        </section>
      </div>

      <div className="space-y-6">
        <section className="a-card sticky top-20 space-y-4 p-5">
          <div>
            <label className="a-label" htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={product.status} className="a-input">
              <option value="ACTIVE">Aktivan (vidljiv na sajtu)</option>
              <option value="DRAFT">Nacrt (skriven)</option>
              <option value="ARCHIVED">Arhiviran</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="featured" defaultChecked={product.featured} /> Istaknut na početnoj strani
          </label>
          <div>
            <label className="a-label" htmlFor="categoryId">Kategorija</label>
            <select id="categoryId" name="categoryId" defaultValue={product.categoryId ?? ""} className="a-input">
              <option value="">— Bez kategorije —</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <Field label="Šifra proizvoda (SKU)" name="sku" defaultValue={product.sku} required />
          <Field label="Redosled prikaza" name="position" defaultValue={product.position} inputMode="numeric" />
          <button className="a-btn-primary w-full" disabled={pending}>{pending ? "Čuvam…" : "Sačuvaj proizvod"}</button>
          {product.id && (
            <Link href={`/proizvod/${product.slug}?preview=1`} target="_blank" className="a-btn-secondary w-full">
              Pregledaj na sajtu
            </Link>
          )}
        </section>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  textarea,
  rows,
  help,
  required,
  placeholder,
  inputMode,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  textarea?: boolean;
  rows?: number;
  help?: string;
  required?: boolean;
  placeholder?: string;
  inputMode?: "numeric" | "text";
}) {
  return (
    <div>
      <label className="a-label" htmlFor={name}>{label}{required && <span className="text-rose-600"> *</span>}</label>
      {textarea ? (
        <textarea id={name} name={name} defaultValue={defaultValue} rows={rows} className="a-input" placeholder={placeholder} />
      ) : (
        <input id={name} name={name} defaultValue={defaultValue} required={required} className="a-input" placeholder={placeholder} inputMode={inputMode} />
      )}
      {help && <p className="a-help">{help}</p>}
    </div>
  );
}
