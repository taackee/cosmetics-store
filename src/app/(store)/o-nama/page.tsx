import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSettings, fillPlaceholders } from "@/lib/settings";
import { pageMetadata } from "@/lib/pages";
import { RichText } from "@/components/store/RichText";
import { MediaOrPlaceholder } from "@/components/store/Placeholder";

export const generateMetadata = () => pageMetadata("o-nama");

export default async function AboutPage() {
  const [page, s] = await Promise.all([db.page.findUnique({ where: { slug: "o-nama" } }), getSettings()]);
  if (!page) notFound();
  return (
    <>
      <section className="container-x grid items-center gap-10 py-14 md:grid-cols-2 md:gap-16 md:py-20">
        <div>
          <p className="eyebrow">{s.about.eyebrow}</p>
          <h1 className="mt-4 text-5xl leading-tight md:text-6xl">{s.about.title}</h1>
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-[2rem]">
          <MediaOrPlaceholder src={s.about.imageUrl} alt={s.about.title} motif="botanical" tone="blush" label="Fotografija brenda" />
        </div>
      </section>
      <section className="container-x max-w-3xl">
        <RichText text={fillPlaceholders(page.content, s)} />
        <div className="mt-12 text-center">
          <Link href="/shop" className="btn-primary">Otkrijte kolekciju</Link>
        </div>
      </section>
    </>
  );
}
