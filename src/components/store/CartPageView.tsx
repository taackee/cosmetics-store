"use client";

import Link from "next/link";
import { useCart } from "./cart";
import { useServerCart } from "./useServerCart";
import { QtyControl } from "./QtyControl";
import { MediaOrPlaceholder, motifForCategory } from "./Placeholder";
import { formatPrice } from "@/lib/format";

export function CartPageView() {
  const { lines, setQty, remove, ready } = useCart();
  const { data, loading } = useServerCart();

  if (!ready) return <div className="container-x py-24 text-center text-cocoa-400">Učitavanje korpe…</div>;

  if (!lines.length) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-5xl">Vaša korpa je prazna</h1>
        <p className="mt-4 text-cocoa-500">Pronađite nešto što će vašu svakodnevicu učiniti lepšom.</p>
        <Link href="/shop" className="btn-primary mt-8">Pogledaj proizvode</Link>
      </div>
    );
  }

  return (
    <div className="container-x py-12 md:py-16">
      <h1 className="text-5xl">Korpa</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <ul className="divide-y divide-cream-300 border-y border-cream-300 lg:col-span-8">
          {lines.map((l) => {
            const server = data?.lines.find((s) => s.variantId === l.variantId);
            return (
              <li key={l.variantId} className="flex gap-4 py-6 sm:gap-6">
                <Link href={`/proizvod/${l.slug}`} className="h-32 w-24 shrink-0 overflow-hidden rounded-xl sm:h-36 sm:w-28">
                  <MediaOrPlaceholder src={l.imageUrl} alt={l.name} motif={motifForCategory(l.categorySlug)} />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex flex-col justify-between gap-1 sm:flex-row">
                    <div>
                      <Link href={`/proizvod/${l.slug}`} className="font-serif text-2xl hover:text-champagne-600">{l.name}</Link>
                      {l.variantName && <p className="text-sm text-cocoa-400">{l.variantName}</p>}
                      <p className="mt-1 text-sm text-cocoa-500">{formatPrice(l.unitPrice)} / kom.</p>
                    </div>
                    <p className="text-lg">{formatPrice(l.unitPrice * l.quantity)}</p>
                  </div>
                  {server?.problem && <p className="mt-2 text-sm text-rose-700" role="alert">{server.problem}</p>}
                  <div className="mt-auto flex items-center gap-5 pt-4">
                    <QtyControl value={l.quantity} onChange={(q) => setQty(l.variantId, q)} max={server ? Math.max(1, server.stock) : 99} small />
                    <button onClick={() => remove(l.variantId)} className="text-sm text-cocoa-400 hover:underline">Ukloni</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="lg:col-span-4">
          <div className="card sticky top-28 p-6">
            <h2 className="text-2xl">Pregled</h2>
            <dl className="mt-5 space-y-3 text-[15px]">
              <div className="flex justify-between"><dt>Međuzbir</dt><dd>{data ? formatPrice(data.subtotal) : "…"}</dd></div>
              <div className="flex justify-between">
                <dt>Dostava (procena)</dt>
                <dd>{data ? (data.shippingFee === 0 ? "Besplatna" : formatPrice(data.shippingFee)) : "…"}</dd>
              </div>
              {data && data.freeShippingRemaining > 0 && (
                <p className="rounded-lg bg-blush-100 px-3 py-2 text-[13px] text-cocoa-500">
                  Dodajte još {formatPrice(data.freeShippingRemaining)} za besplatnu dostavu.
                </p>
              )}
              <div className="flex justify-between border-t border-cream-300 pt-3 text-lg">
                <dt>Ukupno</dt>
                <dd className="font-medium">{data ? formatPrice(data.total) : "…"}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-cocoa-400">Kod za popust možete uneti pri plaćanju.</p>
            <Link
              href="/placanje"
              aria-disabled={loading || data?.hasProblems}
              className={`btn-primary mt-6 w-full ${loading || data?.hasProblems ? "pointer-events-none opacity-50" : ""}`}
            >
              Nastavi na plaćanje
            </Link>
            {data?.hasProblems && <p className="mt-2 text-center text-xs text-rose-700">Uskladite količine sa stanjem da biste nastavili.</p>}
            <Link href="/shop" className="mt-4 block text-center text-sm link-underline">Nastavi kupovinu</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
