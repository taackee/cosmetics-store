"use client";

import { useEffect, useState } from "react";
import type { PricedLine } from "@/lib/pricing";
import { useCart } from "./cart";

export type ServerCart = {
  lines: PricedLine[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  couponError: string | null;
  shippingFee: number;
  total: number;
  vatAmount: number;
  freeShippingRemaining: number;
  hasProblems: boolean;
};

/** Re-prices the local cart on the server whenever it changes. */
export function useServerCart(couponCode?: string) {
  const { lines, ready, replaceAll } = useCart();
  const [data, setData] = useState<ServerCart | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(lines.map((l) => [l.variantId, l.quantity])) + (couponCode ?? "");

  useEffect(() => {
    if (!ready) return;
    if (!lines.length) {
      setData(null);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch("/api/cart", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), couponCode }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((d: ServerCart) => {
        setData(d);
        setLoading(false);
        // Drop lines that no longer exist and refresh display prices.
        const known = new Map(d.lines.map((l) => [l.variantId, l]));
        const next = lines
          .filter((l) => known.has(l.variantId))
          .map((l) => {
            const s = known.get(l.variantId)!;
            return { ...l, unitPrice: s.unitPrice, name: s.name, imageUrl: s.imageUrl };
          });
        if (next.length !== lines.length || next.some((l, i) => l.unitPrice !== lines[i].unitPrice || l.imageUrl !== lines[i].imageUrl)) replaceAll(next);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  return { data, loading };
}
