import Link from "next/link";
import { getSettings, fillPlaceholders } from "@/lib/settings";
import { getCategories } from "@/lib/catalog";
import { CartProvider } from "@/components/store/cart";
import { CartDrawer } from "@/components/store/CartDrawer";
import { AnnouncementBar, Header } from "@/components/store/Header";
import { NewsletterForm } from "@/components/store/NewsletterForm";
import { PageTracker } from "@/components/store/PageTracker";
import { InstagramIcon } from "@/components/icons";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const categories = await getCategories().catch(() => []);
  const messages = s.announcement.enabled
    ? s.announcement.messages.split("\n").map((m) => fillPlaceholders(m.trim(), s)).filter(Boolean)
    : [];

  return (
    <CartProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-white focus:px-4 focus:py-2">
        Pređi na sadržaj
      </a>
      <AnnouncementBar messages={messages} />
      <Header brandName={s.brand.name} logoUrl={s.brand.logoUrl} categories={categories.map((c) => ({ name: c.name, slug: c.slug }))} instagram={s.social.instagram} />
      {!s.store.open && (
        <div className="bg-cocoa-600 px-4 py-2.5 text-center text-sm text-ivory">{s.store.closedMessage}</div>
      )}
      <main id="main" className="min-h-[60vh]">{children}</main>
      <CartDrawer freeThreshold={s.shipping.freeThreshold} />
      <PageTracker />

      <footer className="mt-24 border-t border-cream-300 bg-cream/60">
        <div className="container-x grid gap-12 py-16 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="font-serif text-3xl">{s.brand.name}</p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-cocoa-500">{s.footer.about}</p>
            <div className="mt-6 flex gap-3">
              {s.social.instagram && (
                <a href={s.social.instagram} target="_blank" rel="noopener noreferrer" className="rounded-full border border-cream-400 p-2.5 hover:bg-ivory" aria-label="Instagram">
                  <InstagramIcon />
                </a>
              )}
              {s.social.facebook && (
                <a href={s.social.facebook} target="_blank" rel="noopener noreferrer" className="rounded-full border border-cream-400 px-3 py-2 text-xs hover:bg-ivory">Facebook</a>
              )}
              {s.social.tiktok && (
                <a href={s.social.tiktok} target="_blank" rel="noopener noreferrer" className="rounded-full border border-cream-400 px-3 py-2 text-xs hover:bg-ivory">TikTok</a>
              )}
            </div>
          </div>
          <FooterCol title="Prodavnica" links={[{ href: "/shop", label: "Svi proizvodi" }, ...categories.map((c) => ({ href: `/kategorija/${c.slug}`, label: c.name }))]} />
          <FooterCol
            title="Pomoć"
            links={[
              { href: "/cesta-pitanja", label: "Česta pitanja" },
              { href: "/dostava-i-povrat", label: "Dostava i povrat" },
              { href: "/kontakt", label: "Kontakt" },
              { href: "/o-nama", label: "O nama" },
            ]}
          />
          <div className="md:col-span-4">
            <p className="eyebrow">Newsletter</p>
            <p className="mt-3 text-sm text-cocoa-500">{s.home.newsletterText}</p>
            <div className="mt-4">
              <NewsletterForm variant="footer" source="footer" />
            </div>
            <div className="mt-6 space-y-1 text-sm text-cocoa-500">
              {s.contact.email && <p>{s.contact.email}</p>}
              {s.contact.phone && <p>{s.contact.phone}</p>}
              {s.contact.hours && <p>{s.contact.hours}</p>}
            </div>
          </div>
        </div>
        <div className="border-t border-cream-300">
          <div className="container-x flex flex-col gap-4 py-6 text-xs text-cocoa-400 md:flex-row md:items-center md:justify-between">
            <p>
              © {new Date().getFullYear()} {s.brand.name}. {s.footer.copyright}
            </p>
            <p>{s.footer.paymentInfo} · Dostava: {s.shipping.deliveryTime}</p>
            <div className="flex gap-5">
              <Link href="/politika-privatnosti" className="hover:text-cocoa-600">Politika privatnosti</Link>
              <Link href="/uslovi-koriscenja" className="hover:text-cocoa-600">Uslovi korišćenja</Link>
            </div>
          </div>
        </div>
      </footer>
    </CartProvider>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div className="md:col-span-2">
      <p className="eyebrow">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm text-cocoa-500">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-cocoa-700">{l.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
