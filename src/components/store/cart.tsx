"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * The cart lives in the browser (localStorage) so it persists between visits.
 * It only holds variant ids + quantities + display snapshot. Prices, stock and
 * totals are ALWAYS recalculated on the server (/api/cart and checkout).
 */
export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string | null;
  unitPrice: number;
  imageUrl: string | null;
  categorySlug: string | null;
  quantity: number;
};

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  ready: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (line: Omit<CartLine, "quantity">, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  replaceAll: (lines: CartLine[]) => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "store_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setLines(e.newValue ? JSON.parse(e.newValue) : []);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const add = useCallback((line: Omit<CartLine, "quantity">, qty = 1) => {
    setLines((prev) => {
      const ex = prev.find((l) => l.variantId === line.variantId);
      if (ex) return prev.map((l) => (l.variantId === line.variantId ? { ...l, ...line, quantity: Math.min(99, l.quantity + qty) } : l));
      return [...prev, { ...line, quantity: qty }];
    });
    setOpen(true);
    track("add_to_cart", { productId: line.productId });
  }, []);

  const setQty = useCallback((variantId: string, qty: number) => {
    setLines((prev) =>
      qty <= 0 ? prev.filter((l) => l.variantId !== variantId) : prev.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(99, qty) } : l)),
    );
  }, []);
  const remove = useCallback((variantId: string) => setLines((p) => p.filter((l) => l.variantId !== variantId)), []);
  const clear = useCallback(() => setLines([]), []);
  const replaceAll = useCallback((l: CartLine[]) => setLines(l), []);

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      ready,
      open,
      setOpen,
      add,
      setQty,
      remove,
      clear,
      replaceAll,
      count: lines.reduce((a, l) => a + l.quantity, 0),
      subtotal: lines.reduce((a, l) => a + l.quantity * l.unitPrice, 0),
    }),
    [lines, ready, open, add, setQty, remove, clear, replaceAll],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}

// ── First-party analytics (anonymous random session id, no third parties) ──
function sessionId() {
  try {
    let id = sessionStorage.getItem("sid");
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem("sid", id);
    }
    return id;
  } catch {
    return "anon";
  }
}

export function track(type: string, extra: { productId?: string; orderId?: string } = {}) {
  try {
    const body = JSON.stringify({ type, sessionId: sessionId(), ...extra });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  } catch {}
}
