import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "./db";
import { getSettings, fillPlaceholders } from "./settings";
import { RichText } from "@/components/store/RichText";

/** Static editable pages (managed in admin → Sadržaj → Stranice). */
export const EDITABLE_PAGES = [
  { slug: "o-nama", label: "O nama" },
  { slug: "dostava-i-povrat", label: "Dostava i povrat" },
  { slug: "politika-privatnosti", label: "Politika privatnosti" },
  { slug: "uslovi-koriscenja", label: "Uslovi korišćenja" },
] as const;

export async function pageMetadata(slug: string): Promise<Metadata> {
  const p = await db.page.findUnique({ where: { slug } });
  if (!p) return {};
  return { title: p.seoTitle || p.title, description: p.seoDescription || undefined };
}

export async function ContentPage({ slug, eyebrow }: { slug: string; eyebrow?: string }) {
  const [p, s] = await Promise.all([db.page.findUnique({ where: { slug } }), getSettings()]);
  if (!p) notFound();
  return (
    <article className="container-x max-w-3xl py-14 md:py-20">
      {eyebrow && <p className="eyebrow text-center">{eyebrow}</p>}
      <h1 className="mt-3 text-center text-5xl md:text-6xl">{p.title}</h1>
      <div className="mt-12">
        <RichText text={fillPlaceholders(p.content, s)} />
      </div>
      <p className="mt-12 text-xs text-cocoa-400">Poslednja izmena: {p.updatedAt.toLocaleDateString("sr-Latn-RS")}</p>
    </article>
  );
}
