"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "./cart";
import { BagIcon, CloseIcon, MenuIcon, SearchIcon, InstagramIcon } from "../icons";

type Cat = { name: string; slug: string };

export function AnnouncementBar({ messages }: { messages: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (messages.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % messages.length), 4500);
    return () => clearInterval(t);
  }, [messages.length]);
  if (!messages.length) return null;
  return (
    <div className="bg-blush-200 text-cocoa-600">
      <div className="container-x flex h-9 items-center justify-center text-center text-[12px] tracking-wide">
        <p key={i} className="animate-fade-up truncate">{messages[i]}</p>
      </div>
    </div>
  );
}

export function Header({ brandName, logoUrl, categories, instagram }: { brandName: string; logoUrl?: string; categories: Cat[]; instagram?: string }) {
  const { count, setOpen, ready } = useCart();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMenu(false);
    setSearch(false);
  }, [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  const nav = [
    { href: "/", label: "Početna" },
    { href: "/shop", label: "Prodavnica" },
    { href: "/o-nama", label: "O nama" },
    { href: "/kontakt", label: "Kontakt" },
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className={`sticky top-0 z-50 border-b transition-colors ${scrolled ? "border-cream-300 bg-ivory/95 backdrop-blur" : "border-transparent bg-ivory"}`}>
      <div className="container-x flex h-16 items-center justify-between gap-4 md:h-20">
        <div className="flex flex-1 items-center md:hidden">
          <button onClick={() => setMenu(true)} className="-ml-2 rounded-full p-2" aria-label="Otvori meni">
            <MenuIcon width={22} height={22} />
          </button>
        </div>

        <Link href="/" className="flex items-center gap-2 md:flex-1" aria-label={`${brandName} — početna`}>
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={brandName} className="h-9 w-auto md:h-11" />
          ) : (
            <span className="font-serif text-2xl tracking-[0.04em] md:text-[28px]">{brandName}</span>
          )}
        </Link>

        <nav className="hidden items-center gap-9 md:flex" aria-label="Glavna navigacija">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={`text-[13px] uppercase tracking-[0.16em] transition hover:text-champagne-600 ${isActive(n.href) ? "text-champagne-600" : ""}`}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-1 items-center justify-end gap-1">
          <button onClick={() => setSearch(true)} className="rounded-full p-2.5 hover:bg-cream" aria-label="Pretraga">
            <SearchIcon />
          </button>
          <button onClick={() => setOpen(true)} className="relative rounded-full p-2.5 hover:bg-cream" aria-label={`Korpa, ${count} proizvoda`}>
            <BagIcon />
            {ready && count > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-cocoa-600 px-1 text-[10px] font-medium text-ivory">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menu && (
        <div className="fixed inset-0 z-[70] md:hidden" role="dialog" aria-modal="true" aria-label="Meni">
          <button className="absolute inset-0 bg-cocoa-700/30" onClick={() => setMenu(false)} aria-label="Zatvori meni" />
          <div className="absolute left-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-ivory p-6 shadow-lift">
            <div className="flex items-center justify-between">
              <span className="font-serif text-2xl">{brandName}</span>
              <button onClick={() => setMenu(false)} className="rounded-full p-2" aria-label="Zatvori">
                <CloseIcon />
              </button>
            </div>
            <nav className="mt-10 flex flex-col gap-1" aria-label="Mobilna navigacija">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className={`border-b border-cream-300 py-4 font-serif text-[28px] ${isActive(n.href) ? "text-champagne-600" : ""}`}>
                  {n.label}
                </Link>
              ))}
            </nav>
            <p className="eyebrow mt-10">Kategorije</p>
            <div className="mt-3 flex flex-col gap-3">
              {categories.map((c) => (
                <Link key={c.slug} href={`/kategorija/${c.slug}`} className="text-[15px] text-cocoa-500">
                  {c.name}
                </Link>
              ))}
            </div>
            <div className="mt-auto flex items-center gap-4 pt-8 text-sm text-cocoa-400">
              {instagram && (
                <a href={instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                  <InstagramIcon /> Instagram
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {search && <SearchOverlay onClose={() => setSearch(false)} />}
    </header>
  );
}

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Pretraga">
      <button className="absolute inset-0 bg-cocoa-700/30" onClick={onClose} aria-label="Zatvori pretragu" />
      <div className="relative animate-fade-up bg-ivory py-8 shadow-lift">
        <form
          className="container-x flex items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) router.push(`/pretraga?q=${encodeURIComponent(q.trim())}`);
          }}
        >
          <SearchIcon className="shrink-0 text-cocoa-400" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pretražite proizvode, mirise…"
            className="flex-1 border-b border-cream-400 bg-transparent py-3 font-serif text-2xl placeholder:text-cocoa-400/50 focus:border-champagne-400 focus:outline-none md:text-3xl"
            aria-label="Pojam za pretragu"
          />
          <button type="button" onClick={onClose} className="rounded-full p-2" aria-label="Zatvori">
            <CloseIcon />
          </button>
        </form>
      </div>
    </div>
  );
}
