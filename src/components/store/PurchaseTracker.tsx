"use client";

import { useEffect } from "react";
import { track } from "./cart";

export function PurchaseTracker({ orderId }: { orderId: string }) {
  useEffect(() => {
    const k = `tracked_${orderId}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
    track("purchase", { orderId });
  }, [orderId]);
  return null;
}
