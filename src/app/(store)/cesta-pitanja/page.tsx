import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings, fillPlaceholders } from "@/lib/settings";
import { Accordion } from "@/components/store/ProductDetail";

export const metadata: Metadata = { title: "Česta pitanja" };

export default async function FaqPage() {
  const [items, s] = await Promise.all([db.faqItem.findMany({ where: { active: true }, orderBy: { position: "asc" } }), getSettings()]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.question, acceptedAnswer: { "@type": "Answer", text: fillPlaceholders(i.answer, s) } })),
  };
  return (
    <div className="container-x max-w-3xl py-14 md:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="eyebrow text-center">Pomoć</p>
      <h1 className="mt-3 text-center text-5xl md:text-6xl">Česta pitanja</h1>
      <div className="mt-12">
        {items.length ? (
          <Accordion items={items.map((i) => ({ title: i.question, body: fillPlaceholders(i.answer, s) }))} />
        ) : (
          <p className="text-center text-cocoa-400">Pitanja će uskoro biti dodata.</p>
        )}
      </div>
      <p className="mt-12 text-center text-cocoa-500">
        Niste pronašli odgovor? <Link href="/kontakt" className="link-underline">Pišite nam</Link>.
      </p>
    </div>
  );
}
