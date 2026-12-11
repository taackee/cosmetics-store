import type { Metadata } from "next";
import { CartPageView } from "@/components/store/CartPageView";

export const metadata: Metadata = { title: "Korpa", robots: { index: false } };

export default function CartPage() {
  return <CartPageView />;
}
