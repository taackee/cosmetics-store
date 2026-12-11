"use client";

import { useState } from "react";
import type { ProductCardData } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { useCart } from "./cart";
import { MediaOrPlaceholder, motifForCategory } from "./Placeholder";
import { QtyControl } from "./QtyControl";
import { ChevronDown } from "../icons";

export function ProductGallery({ images, name, categorySlug }: { images: { url: string; alt: string }[]; name: string; categorySlug: string | null }) {
  const [i, setI] = useState(0);
  const motif = motifForCategory(categorySlug);
  const slots = images.length ? images : [null, null, null];
  const current = images[i];
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <div className="flex gap-3 md:flex-col">
        {slots.map((img, idx) => (
          <button
            key={idx}
            onClick={() => setI(idx)}
            className={`aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-lg border transition md:w-20 ${idx === i ? "border-cocoa-600" : "border-transparent opacity-80 hover:opacity-100"}`}
            aria-label={`Slika ${idx + 1}`}
          >
            <MediaOrPlaceholder src={img?.url} alt={img?.alt ?? name} motif={idx === 0 ? motif : idx === 1 ? "botanical" : "ritual"} tone={idx === 1 ? "blush" : "cream"} />
          </button>
        ))}
      </div>
      <div className="relative aspect-[4/5] flex-1 overflow-hidden rounded-[1.75rem]">
        <MediaOrPlaceholder
          src={current?.url}
          alt={current?.alt ?? name}
          motif={images.length ? motif : i === 0 ? motif : i === 1 ? "botanical" : "ritual"}
          tone={!images.length && i === 1 ? "blush" : "cream"}
          label={current ? undefined : "Fotografija proizvoda uskoro"}
          priority
        />
      </div>
    </div>
  );
}

export function ProductPurchase({ product: p }: { product: ProductCardData }) {
  const { add } = useCart();
  const [variantId, setVariantId] = useState(p.variants.find((v) => v.stock > 0)?.id ?? p.variants[0]?.id);
  const [qty, setQty] = useState(1);
  const v = p.variants.find((x) => x.id === variantId) ?? p.variants[0];
  const multi = p.variants.length > 1;
  const stock = v?.stock ?? 0;

  return (
    <div className="mt-7">
      <p className="text-2xl">
        {v && v.price < v.regularPrice && <span className="mr-3 text-lg text-cocoa-400 line-through">{formatPrice(v.regularPrice)}</span>}
        {formatPrice(v?.price ?? p.price)}
      </p>

      {multi && (
        <div className="mt-6">
          <p className="mb-2 text-[13px] text-cocoa-500">Izaberite varijantu</p>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {p.variants.map((x) => (
              <button
                key={x.id}
                role="radio"
                aria-checked={x.id === v?.id}
                onClick={() => {
                  setVariantId(x.id);
                  setQty(1);
                }}
                className={`rounded-full border px-5 py-2 text-sm transition ${x.id === v?.id ? "border-cocoa-600 bg-cocoa-600 text-ivory" : "border-cream-400 hover:border-cocoa-400"} ${x.stock <= 0 ? "opacity-50" : ""}`}
              >
                {x.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className={`mt-5 flex items-center gap-2 text-sm ${stock > 0 ? "text-emerald-800" : "text-rose-700"}`}>
        <span className={`h-2 w-2 rounded-full ${stock > 0 ? "bg-emerald-600" : "bg-rose-600"}`} />
        {stock <= 0 ? "Trenutno nema na stanju" : stock <= 5 ? `Na stanju — još samo ${stock} kom.` : "Na stanju"}
      </p>

      <div className="mt-5 flex items-center gap-3">
        <QtyControl value={qty} onChange={(q) => setQty(Math.max(1, q))} max={Math.max(1, stock)} />
        <button
          className="btn-primary h-12 flex-1 text-[13px]"
          disabled={!v || stock <= 0}
          onClick={() =>
            v &&
            add(
              { variantId: v.id, productId: p.id, slug: p.slug, name: p.name, variantName: multi ? v.name : null, unitPrice: v.price, imageUrl: p.imageUrl, categorySlug: p.categorySlug },
              qty,
            )
          }
        >
          {stock > 0 ? `Dodaj u korpu — ${formatPrice((v?.price ?? 0) * qty)}` : "Rasprodato"}
        </button>
      </div>
    </div>
  );
}

export function Accordion({ items, defaultOpen }: { items: { title: string; body: string }[]; defaultOpen?: number }) {
  const [open, setOpen] = useState<number | null>(defaultOpen ?? null);
  return (
    <div className="divide-y divide-cream-300 border-y border-cream-300">
      {items.map((it, i) => (
        <div key={it.title}>
          <button className="flex w-full items-center justify-between py-4 text-left" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
            <span className="text-[13px] uppercase tracking-[0.16em]">{it.title}</span>
            <ChevronDown className={`transition ${open === i ? "rotate-180" : ""}`} width={18} height={18} />
          </button>
          {open === i && (
            <div className="animate-fade-up pb-5 text-[15px] leading-relaxed text-cocoa-500">
              {it.body.split(/\n{2,}/).map((para, k) => (
                <p key={k} className="mb-3 whitespace-pre-line">{para}</p>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
