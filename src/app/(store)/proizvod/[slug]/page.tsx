import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { getCurrentAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductGallery, ProductPurchase, Accordion } from "@/components/store/ProductDetail";
import { ProductViewTracker } from "@/components/store/PageTracker";
import { TruckIcon, ShieldIcon } from "@/components/icons";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const res = await getProductBySlug(slug, true);
  if (!res) return {};
  const p = res.raw;
  return {
    title: p.seoTitle || p.name,
    description: p.seoDescription || p.shortDescription,
    openGraph: { images: res.card.imageUrl ? [res.card.imageUrl] : undefined },
    robots: p.status !== "ACTIVE" ? { index: false } : undefined,
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const isAdminPreview = preview === "1" && !!(await getCurrentAdmin());
  const res = await getProductBySlug(slug, isAdminPreview);
  if (!res) notFound();
  const { raw: p, card } = res;
  const s = await getSettings();
  const others = (await getProducts({ take: 12 })).filter((x) => x.id !== p.id);
  // Prefer products from other categories (completing the ritual), then same category.
  const related = [...others.filter((x) => x.categorySlug !== card.categorySlug), ...others.filter((x) => x.categorySlug === card.categorySlug)].slice(0, 3);

  const sections = [
    { title: "Opis", body: p.description },
    { title: "Mirisne note", body: p.fragranceNotes },
    { title: "Sastojci", body: p.ingredients },
    { title: "Način upotrebe", body: p.usage },
    {
      title: "Dostava i povrat",
      body: `${s.shipping.info}\n\nRok isporuke: ${s.shipping.deliveryTime}.\nCena dostave: ${formatPrice(s.shipping.fee)}${s.shipping.freeThreshold > 0 ? ` — besplatna za porudžbine iznad ${formatPrice(s.shipping.freeThreshold)}` : ""}.`,
    },
  ].filter((x): x is { title: string; body: string } => !!x.body);

  const details = [p.volume && `Zapremina: ${p.volume}`, p.weight && `Težina: ${p.weight}`, `Šifra: ${p.sku}`].filter(Boolean) as string[];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    description: p.shortDescription,
    image: card.images.map((i) => i.url),
    brand: { "@type": "Brand", name: s.brand.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "RSD",
      price: card.price,
      availability: card.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <ProductViewTracker productId={p.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {isAdminPreview && p.status !== "ACTIVE" && (
        <div className="bg-amber-100 py-2 text-center text-sm text-amber-900">Pregled — proizvod nije objavljen (status: {p.status === "DRAFT" ? "nacrt" : "arhiviran"}).</div>
      )}
      <div className="container-x pt-6">
        <nav className="text-xs text-cocoa-400" aria-label="Putanja">
          <Link href="/" className="hover:text-cocoa-600">Početna</Link> <span className="mx-1.5">/</span>
          <Link href="/shop" className="hover:text-cocoa-600">Prodavnica</Link>
          {card.categorySlug && (
            <>
              <span className="mx-1.5">/</span>
              <Link href={`/kategorija/${card.categorySlug}`} className="hover:text-cocoa-600">{card.categoryName}</Link>
            </>
          )}
        </nav>
      </div>

      <section className="container-x grid gap-10 pb-16 pt-6 md:grid-cols-12 md:gap-14 lg:pb-24">
        <div className="md:col-span-7">
          <ProductGallery images={card.images} name={p.name} categorySlug={card.categorySlug} />
        </div>
        <div className="md:col-span-5">
          <div className="md:sticky md:top-28">
            {card.categoryName && <p className="eyebrow">{card.categoryName}</p>}
            <h1 className="mt-3 text-4xl leading-tight md:text-5xl">{p.name}</h1>
            {p.isSampleData && (
              <p className="mt-3 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-800">Primer proizvoda — podaci se menjaju u admin panelu</p>
            )}
            <p className="mt-5 text-[17px] leading-relaxed text-cocoa-500">{p.shortDescription}</p>

            <ProductPurchase product={card} />

            <ul className="mt-8 space-y-3 border-t border-cream-300 pt-6 text-sm text-cocoa-500">
              <li className="flex items-center gap-3"><TruckIcon className="text-champagne-500" /> Dostava za {s.shipping.deliveryTime}{s.shipping.freeThreshold > 0 && `, besplatna iznad ${formatPrice(s.shipping.freeThreshold)}`}</li>
              <li className="flex items-center gap-3"><ShieldIcon className="text-champagne-500" /> Plaćanje pouzećem ili uplatom na račun</li>
            </ul>

            <div className="mt-8">
              <Accordion items={sections} defaultOpen={0} />
              {details.length > 0 && <p className="mt-4 text-xs text-cocoa-400">{details.join(" · ")}</p>}
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-x border-t border-cream-300 pt-16">
          <h2 className="text-center text-4xl">Možda će vam se dopasti</h2>
          <div className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <ProductCard key={r.id} p={r} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
