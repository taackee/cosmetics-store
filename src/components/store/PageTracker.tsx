"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "./cart";

export function PageTracker() {
  const path = usePathname();
  useEffect(() => {
    track("page_view");
  }, [path]);
  return null;
}

export function ProductViewTracker({ productId }: { productId: string }) {
  useEffect(() => {
    track("product_view", { productId });
  }, [productId]);
  return null;
}
