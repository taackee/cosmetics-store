"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function SortSelect({ value }: { value?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <label className="flex items-center gap-2">
      <span className="sr-only md:not-sr-only">Sortiraj:</span>
      <select
        value={value ?? ""}
        onChange={(e) => {
          const p = new URLSearchParams(params);
          if (e.target.value) p.set("sort", e.target.value);
          else p.delete("sort");
          router.push(`${pathname}?${p.toString()}`);
        }}
        className="rounded-full border border-cream-400 bg-transparent px-4 py-2 text-[13px] text-cocoa-600 focus:outline-none"
      >
        <option value="">Preporučeno</option>
        <option value="new">Najnovije</option>
        <option value="price-asc">Cena: niža → viša</option>
        <option value="price-desc">Cena: viša → niža</option>
      </select>
    </label>
  );
}
