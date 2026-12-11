"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "./cart";
import { CloseIcon } from "../icons";
import { QtyControl } from "./QtyControl";
import { MediaOrPlaceholder, motifForCategory } from "./Placeholder";
import { formatPrice } from "@/lib/format";

export function CartDrawer({ freeThreshold }: { freeThreshold: number }) {
  const { open, setOpen, lines, setQty, remove, subtotal, count } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  if (!open) return null;
  const remaining = Math.max(0, freeThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Korpa">
      <button className="absolute inset-0 bg-cocoa-700/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} aria-label="Zatvori korpu" />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md animate-slide-in flex-col bg-ivory shadow-lift">
        <div className="flex items-center justify-between border-b border-cream-300 px-6 py-5">
          <h2 className="font-serif text-2xl">Vaša korpa <span className="text-base text-cocoa-400">({count})</span></h2>
          <button onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-cream" aria-label="Zatvori">
            <CloseIcon />
          </button>
        </div>

        {freeThreshold > 0 && lines.length > 0 && (
          <div className="border-b border-cream-300 bg-blush-100 px-6 py-3 text-center text-[13px] text-cocoa-500">
            {remaining > 0 ? (
              <>Još <strong>{formatPrice(remaining)}</strong> do besplatne dostave</>
            ) : (
              <>Ostvarili ste <strong>besplatnu dostavu</strong> ✨</>
            )}
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-cream-300">
              <div className="h-full bg-champagne-400 transition-all" style={{ width: `${Math.min(100, (subtotal / freeThreshold) * 100)}%` }} />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-serif text-2xl">Vaša korpa je prazna</p>
              <p className="mt-2 text-sm text-cocoa-400">Vreme je za mali ritual samo za vas.</p>
              <Link href="/shop" onClick={() => setOpen(false)} className="btn-primary mt-6">
                Pogledaj proizvode
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-cream-300">
              {lines.map((l) => (
                <li key={l.variantId} className="flex gap-4 py-5">
                  <Link href={`/proizvod/${l.slug}`} onClick={() => setOpen(false)} className="h-24 w-20 shrink-0 overflow-hidden rounded-lg">
                    <MediaOrPlaceholder src={l.imageUrl} alt={l.name} motif={motifForCategory(l.categorySlug)} />
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <div>
                        <p className="font-serif text-lg leading-tight">{l.name}</p>
                        {l.variantName && <p className="text-xs text-cocoa-400">{l.variantName}</p>}
                      </div>
                      <p className="whitespace-nowrap text-sm">{formatPrice(l.unitPrice * l.quantity)}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <QtyControl value={l.quantity} onChange={(q) => setQty(l.variantId, q)} small />
                      <button onClick={() => remove(l.variantId)} className="text-xs text-cocoa-400 underline-offset-4 hover:underline">
                        Ukloni
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-cream-300 px-6 py-5">
            <div className="flex justify-between text-[15px]">
              <span>Međuzbir</span>
              <span className="font-medium">{formatPrice(subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-cocoa-400">Dostava i eventualni popust obračunavaju se pri plaćanju.</p>
            <Link href="/placanje" onClick={() => setOpen(false)} className="btn-primary mt-4 w-full">
              Nastavi na plaćanje
            </Link>
            <Link href="/korpa" onClick={() => setOpen(false)} className="mt-3 block text-center text-sm link-underline">
              Pogledaj korpu
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
