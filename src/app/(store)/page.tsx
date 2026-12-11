import Link from "next/link";
import { getSettings, fillPlaceholders } from "@/lib/settings";
import { getCategories, getProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/store/ProductCard";
import { MediaOrPlaceholder, Placeholder, motifForCategory } from "@/components/store/Placeholder";
import { NewsletterForm } from "@/components/store/NewsletterForm";
import { ArrowRight, DropIcon, HeartIcon, InstagramIcon, LeafIcon, SparkleIcon } from "@/components/icons";

export default async function HomePage() {
  const s = await getSettings();
  const h = s.home;
  const [featured, categories] = await Promise.all([getProducts({ featured: true, take: 6 }), getCategories()]);
  const products = featured.length ? featured : await getProducts({ take: 3 });

  const benefits = [
    { t: h.benefit1Title, d: h.benefit1Text, I: SparkleIcon },
    { t: h.benefit2Title, d: h.benefit2Text, I: HeartIcon },
    { t: h.benefit3Title, d: h.benefit3Text, I: LeafIcon },
    { t: h.benefit4Title, d: h.benefit4Text, I: DropIcon },
  ].filter((b) => b.t);

  return (
    <>
      {/* B. Hero */}
      <section className="relative overflow-hidden">
        <div className="container-x grid items-center gap-10 pb-16 pt-8 md:grid-cols-12 md:gap-8 md:pb-24 md:pt-12">
          <div className="order-2 animate-fade-up md:order-1 md:col-span-6 md:pr-8">
            {s.hero.eyebrow && <p className="eyebrow">{s.hero.eyebrow}</p>}
            <h1 className="mt-5 text-[44px] leading-[1.02] sm:text-6xl lg:text-[80px]">{s.hero.headline}</h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-cocoa-500">{s.hero.description}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/shop" className="btn-primary">{s.hero.primaryCta}</Link>
              <Link href="#kolekcija" className="btn-outline">{s.hero.secondaryCta}</Link>
            </div>
          </div>
          <div className="order-1 md:order-2 md:col-span-6">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] sm:aspect-[5/5] md:aspect-[4/5]">
              <MediaOrPlaceholder src={s.hero.imageUrl} alt={s.hero.headline} motif="ritual" tone="blush" label="Hero fotografija" priority />
            </div>
            <div className="absolute hidden h-40 w-40 -translate-x-10 -translate-y-24 rounded-full bg-champagne-300/30 blur-3xl md:block" aria-hidden />
          </div>
        </div>
      </section>

      {/* C. Featured products */}
      <section id="kolekcija" className="container-x scroll-mt-24 py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{h.featuredEyebrow}</p>
          <h2 className="mt-4 text-4xl md:text-5xl">{h.featuredTitle}</h2>
          <p className="mt-4 text-cocoa-500">{h.featuredText}</p>
        </div>
        {products.length ? (
          <div className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {products.slice(0, 6).map((p, i) => (
              <ProductCard key={p.id} p={p} priority={i < 3} />
            ))}
          </div>
        ) : (
          <p className="mt-12 text-center text-cocoa-400">Proizvodi uskoro stižu.</p>
        )}
      </section>

      {/* D. Brand experience */}
      <section className="bg-blush-100 py-20 md:py-28">
        <div className="container-x grid items-center gap-12 md:grid-cols-2 md:gap-20">
          <div className="grid grid-cols-5 gap-4">
            <div className="col-span-3 aspect-[3/4] overflow-hidden rounded-[1.75rem]">
              <MediaOrPlaceholder src={h.experienceImageUrl} alt={h.experienceTitle} motif="botanical" label="Lifestyle fotografija" />
            </div>
            <div className="col-span-2 mt-16 aspect-[3/4] overflow-hidden rounded-[1.75rem]">
              <Placeholder motif="mist" tone="ivory" />
            </div>
          </div>
          <div>
            <p className="eyebrow">{h.experienceEyebrow}</p>
            <h2 className="mt-4 text-4xl leading-tight md:text-6xl">{h.experienceTitle}</h2>
            {h.experienceText.split(/\n{2,}/).map((para, i) => (
              <p key={i} className="mt-6 text-[17px] leading-relaxed text-cocoa-500">{para}</p>
            ))}
            <Link href="/o-nama" className="mt-8 inline-flex items-center gap-2 text-sm uppercase tracking-[0.16em] link-underline">
              {h.experienceCta} <ArrowRight width={16} height={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* E. Benefits */}
      {benefits.length > 0 && (
        <section className="container-x py-20 md:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">{h.benefitsEyebrow}</p>
            <h2 className="mt-4 text-4xl md:text-5xl">{h.benefitsTitle}</h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(({ t, d, I }) => (
              <div key={t} className="card p-8 text-center transition hover:shadow-soft">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blush-200 text-champagne-600">
                  <I width={24} height={24} />
                </div>
                <h3 className="mt-6 text-2xl">{t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-cocoa-500">{d}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* F. Product discovery — categories */}
      <section className="container-x pb-20 md:pb-28">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="eyebrow">{h.discoveryEyebrow}</p>
            <h2 className="mt-4 text-4xl md:text-5xl">{h.discoveryTitle}</h2>
            <p className="mt-4 text-cocoa-500">{h.discoveryText}</p>
          </div>
          <Link href="/shop" className="btn-outline shrink-0">{h.discoveryCta}</Link>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {categories.map((c) => (
            <Link key={c.id} href={`/kategorija/${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[1.75rem] md:aspect-[3/4]">
              <div className="h-full w-full transition duration-700 group-hover:scale-[1.03]">
                <Placeholder motif={motifForCategory(c.slug)} />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cocoa-700/35 to-transparent p-7 text-ivory">
                <h3 className="text-3xl">{c.name}</h3>
                <span className="mt-2 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em]">
                  Otkrij <ArrowRight width={14} height={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Promotional banner */}
      {h.promoEnabled && (
        <section className="container-x pb-20 md:pb-28">
          <div className="grid overflow-hidden rounded-[2rem] bg-cream md:grid-cols-2">
            <div className="flex flex-col justify-center p-10 md:p-16">
              <h2 className="text-4xl md:text-5xl">{h.promoTitle}</h2>
              <p className="mt-4 max-w-md text-cocoa-500">{fillPlaceholders(h.promoText, s)}</p>
              <Link href={h.promoLink || "/shop"} className="btn-primary mt-8 self-start">{h.promoCta}</Link>
            </div>
            <div className="aspect-[4/3] md:aspect-auto">
              <MediaOrPlaceholder src={h.promoImageUrl} alt={h.promoTitle} motif="ritual" tone="blush" label="Promo fotografija" />
            </div>
          </div>
        </section>
      )}

      {/* G. Newsletter */}
      <section className="bg-cream/70 py-20 md:py-24">
        <div className="container-x text-center">
          <p className="eyebrow">Newsletter</p>
          <h2 className="mx-auto mt-4 max-w-2xl text-4xl md:text-5xl">{h.newsletterTitle}</h2>
          <p className="mx-auto mt-4 max-w-lg text-cocoa-500">{h.newsletterText}</p>
          <div className="mt-10">
            <NewsletterForm />
          </div>
        </div>
      </section>

      {/* H. Social */}
      <section className="container-x pt-20 md:pt-28">
        <div className="text-center">
          <p className="eyebrow">Instagram</p>
          <h2 className="mt-4 text-4xl md:text-5xl">{h.socialTitle}</h2>
          <p className="mx-auto mt-4 max-w-lg text-cocoa-500">{h.socialText}</p>
        </div>
        <div className="mt-12 grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3">
          {(["jar", "botanical", "bottle", "ritual", "mist", "botanical"] as const).map((m, i) => (
            <a key={i} href={s.social.instagram || "#"} target="_blank" rel="noopener noreferrer" className="group relative aspect-square overflow-hidden rounded-xl" aria-label="Instagram objava">
              <Placeholder motif={m} tone={i % 2 ? "blush" : "cream"} />
              <span className="absolute inset-0 flex items-center justify-center bg-cocoa-700/0 text-ivory opacity-0 transition group-hover:bg-cocoa-700/25 group-hover:opacity-100">
                <InstagramIcon width={26} height={26} />
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
