"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProductCardData } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { useCart } from "./cart";
import { MediaOrPlaceholder, motifForCategory } from "./Placeholder";
import { CloseIcon, EyeIcon } from "../icons";
import { QtyControl } from "./QtyControl";

export function ProductCard({ p, priority }: { p: ProductCardData; priority?: boolean }) {
  const [quick, setQuick] = useState(false);
  const { add } = useCart();
  const multi = p.variants.length > 1;
  const [variantId, setVariantId] = useState(p.variants[0]?.id);
  const v = p.variants.find((x) => x.id === variantId) ?? p.variants[0];

  const addToCart = () => {
    if (!v) return;
    add({ variantId: v.id, productId: p.id, slug: p.slug, name: p.name, variantName: multi ? v.name : null, unitPrice: v.price, imageUrl: p.imageUrl, categorySlug: p.categorySlug });
  };

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-cream">
        <Link href={`/proizvod/${p.slug}`} aria-label={p.name} className="block h-full w-full transition duration-500 group-hover:scale-[1.02]">
          <MediaOrPlaceholder src={p.imageUrl} alt={p.name} motif={motifForCategory(p.categorySlug)} priority={priority} label={p.imageUrl ? undefined : "Fotografija uskoro"} />
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {p.onSale && <span className="badge bg-cocoa-600 text-ivory">Akcija</span>}
          {!p.inStock && <span className="badge bg-white/90 text-cocoa-500">Rasprodato</span>}
        </div>
        <button
          onClick={() => setQuick(true)}
          className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-ivory/90 px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] opacity-100 shadow-soft backdrop-blur transition md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus:translate-y-0 md:focus:opacity-100"
          aria-label={`Brzi pregled: ${p.name}`}
        >
          <EyeIcon width={15} height={15} /> Brzi pregled
        </button>
      </div>

      <div className="flex flex-1 flex-col pt-4">
        {p.categoryName && <p className="eyebrow mb-1.5">{p.categoryName}</p>}
        <h3 className="font-serif text-[22px] leading-tight">
          <Link href={`/proizvod/${p.slug}`} className="hover:text-champagne-600">{p.name}</Link>
        </h3>
        {p.shortDescription && <p className="mt-1.5 line-clamp-2 text-sm text-cocoa-400">{p.shortDescription}</p>}

        {multi && (
          <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Varijanta">
            {p.variants.map((x) => (
              <button
                key={x.id}
                role="radio"
                aria-checked={x.id === v?.id}
                onClick={() => setVariantId(x.id)}
                className={`rounded-full border px-3 py-1 text-xs transition ${x.id === v?.id ? "border-cocoa-600 bg-cocoa-600 text-ivory" : "border-cream-400 hover:border-cocoa-400"}`}
              >
                {x.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <p className="text-[15px]">
            {v && v.price < v.regularPrice && <span className="mr-2 text-cocoa-400 line-through">{formatPrice(v.regularPrice)}</span>}
            <span className="font-medium">{formatPrice(v?.price ?? p.price)}</span>
          </p>
          <button onClick={addToCart} disabled={!v || v.stock <= 0} className="btn-primary btn-sm">
            {v && v.stock > 0 ? "Dodaj u korpu" : "Rasprodato"}
          </button>
        </div>
      </div>

      {quick && <QuickView p={p} onClose={() => setQuick(false)} />}
    </article>
  );
}

function QuickView({ p, onClose }: { p: ProductCardData; onClose: () => void }) {
  const { add } = useCart();
  const [variantId, setVariantId] = useState(p.variants[0]?.id);
  const [qty, setQty] = useState(1);
  const v = p.variants.find((x) => x.id === variantId) ?? p.variants[0];
  const multi = p.variants.length > 1;
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={`Brzi pregled: ${p.name}`}>
      <button className="absolute inset-0 bg-cocoa-700/35" onClick={onClose} aria-label="Zatvori" />
      <div className="relative grid max-h-[92vh] w-full max-w-3xl animate-fade-up overflow-y-auto rounded-t-3xl bg-ivory shadow-lift sm:grid-cols-2 sm:rounded-3xl">
        <button onClick={onClose} className="absolute right-3 top-3 z-10 rounded-full bg-ivory/90 p-2" aria-label="Zatvori">
          <CloseIcon />
        </button>
        <div className="aspect-[4/5] sm:aspect-auto">
          <MediaOrPlaceholder src={p.imageUrl} alt={p.name} motif={motifForCategory(p.categorySlug)} />
        </div>
        <div className="flex flex-col p-6 sm:p-8">
          {p.categoryName && <p className="eyebrow">{p.categoryName}</p>}
          <h2 className="mt-2 font-serif text-3xl">{p.name}</h2>
          <p className="mt-3 text-lg">
            {v && v.price < v.regularPrice && <span className="mr-2 text-cocoa-400 line-through">{formatPrice(v.regularPrice)}</span>}
            {formatPrice(v?.price ?? p.price)}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-cocoa-500">{p.shortDescription}</p>
          {multi && (
            <div className="mt-5 flex flex-wrap gap-2">
              {p.variants.map((x) => (
                <button key={x.id} onClick={() => setVariantId(x.id)} className={`rounded-full border px-4 py-1.5 text-sm ${x.id === v?.id ? "border-cocoa-600 bg-cocoa-600 text-ivory" : "border-cream-400"}`}>
                  {x.name}
                </button>
              ))}
            </div>
          )}
          <div className="mt-6 flex items-center gap-3">
            <QtyControl value={qty} onChange={(q) => setQty(Math.max(1, q))} max={Math.max(1, v?.stock ?? 1)} />
            <button
              className="btn-primary flex-1"
              disabled={!v || v.stock <= 0}
              onClick={() => {
                if (!v) return;
                add({ variantId: v.id, productId: p.id, slug: p.slug, name: p.name, variantName: multi ? v.name : null, unitPrice: v.price, imageUrl: p.imageUrl, categorySlug: p.categorySlug }, qty);
                onClose();
              }}
            >
              {v && v.stock > 0 ? "Dodaj u korpu" : "Rasprodato"}
            </button>
          </div>
          <Link href={`/proizvod/${p.slug}`} className="mt-5 text-sm link-underline" onClick={onClose}>
            Svi detalji proizvoda
          </Link>
        </div>
      </div>
    </div>
  );
}
