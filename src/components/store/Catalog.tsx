import Link from "next/link";
import type { ProductCardData } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { SortSelect } from "./SortSelect";

export function CatalogView({
  eyebrow,
  title,
  description,
  products,
  categories,
  activeSlug,
  sort,
}: {
  eyebrow?: string;
  title: string;
  description?: string | null;
  products: ProductCardData[];
  categories: { slug: string; name: string }[];
  activeSlug?: string;
  sort?: string;
}) {
  const pill = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-[13px] transition ${active ? "border-cocoa-600 bg-cocoa-600 text-ivory" : "border-cream-400 hover:border-cocoa-400"}`;
  return (
    <div className="container-x py-12 md:py-16">
      <div className="mx-auto max-w-2xl text-center">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-3 text-5xl md:text-6xl">{title}</h1>
        {description && <p className="mt-4 text-cocoa-500">{description}</p>}
      </div>

      <div className="mt-10 flex flex-col gap-4 border-y border-cream-300 py-4 md:flex-row md:items-center md:justify-between">
        <nav className="-mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0" aria-label="Kategorije">
          <Link href="/shop" className={pill(!activeSlug)}>Sve</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/kategorija/${c.slug}`} className={pill(activeSlug === c.slug)}>
              {c.name}
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-4 text-sm text-cocoa-400 md:justify-end">
          <span>{products.length} {products.length === 1 ? "proizvod" : "proizvoda"}</span>
          <SortSelect value={sort} />
        </div>
      </div>

      {products.length ? (
        <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p, i) => (
            <ProductCard key={p.id} p={p} priority={i < 3} />
          ))}
        </div>
      ) : (
        <div className="py-24 text-center">
          <p className="font-serif text-3xl">Ovde još nema proizvoda</p>
          <p className="mt-3 text-cocoa-400">Uskoro dodajemo nove rituale. Pogledajte ostatak kolekcije.</p>
          <Link href="/shop" className="btn-outline mt-8">Svi proizvodi</Link>
        </div>
      )}
    </div>
  );
}
