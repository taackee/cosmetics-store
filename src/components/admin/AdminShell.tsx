"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { logout } from "@/app/admin/auth-actions";
import { BellIcon, CloseIcon, MenuIcon } from "../icons";

type Role = "OWNER" | "MANAGER" | "STAFF";
const RANK: Record<Role, number> = { STAFF: 1, MANAGER: 2, OWNER: 3 };

const NAV: { href: string; label: string; min: Role; icon: string }[] = [
  { href: "/admin", label: "Pregled", min: "STAFF", icon: "◎" },
  { href: "/admin/porudzbine", label: "Porudžbine", min: "STAFF", icon: "▤" },
  { href: "/admin/proizvodi", label: "Proizvodi", min: "STAFF", icon: "◇" },
  { href: "/admin/kategorije", label: "Kategorije", min: "MANAGER", icon: "▦" },
  { href: "/admin/zalihe", label: "Zalihe", min: "STAFF", icon: "▥" },
  { href: "/admin/kupci", label: "Kupci", min: "STAFF", icon: "◍" },
  { href: "/admin/popusti", label: "Popusti i kuponi", min: "MANAGER", icon: "%" },
  { href: "/admin/analitika", label: "Analitika", min: "MANAGER", icon: "↗" },
  { href: "/admin/sadrzaj", label: "Sadržaj sajta", min: "MANAGER", icon: "✎" },
  { href: "/admin/newsletter", label: "Newsletter", min: "MANAGER", icon: "✉" },
  { href: "/admin/poruke", label: "Poruke", min: "STAFF", icon: "☏" },
  { href: "/admin/podesavanja", label: "Podešavanja", min: "OWNER", icon: "⚙" },
];

type Notif = { id: string; title: string; body: string | null; link: string | null; read: boolean; createdAt: string };

export function AdminShell({
  children,
  brandName,
  user,
  newOrders,
}: {
  children: React.ReactNode;
  brandName: string;
  user: { name: string; email: string; role: Role; roleLabel: string };
  newOrders: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const items = NAV.filter((n) => RANK[user.role] >= RANK[n.min]);
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <Link href="/admin" className="font-serif text-2xl text-cocoa-600">{brandName}</Link>
        <p className="text-xs text-stone-500">Administracija</p>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Admin navigacija">
        {items.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active(n.href) ? "bg-cocoa-600 text-white" : "text-stone-700 hover:bg-stone-100"}`}
          >
            <span className="w-4 text-center opacity-70" aria-hidden>{n.icon}</span>
            <span className="flex-1">{n.label}</span>
            {n.href === "/admin/porudzbine" && newOrders > 0 && (
              <span className={`rounded-full px-2 text-xs ${active(n.href) ? "bg-white/20" : "bg-blush-300 text-cocoa-700"}`}>{newOrders}</span>
            )}
          </Link>
        ))}
      </nav>
      <div className="border-t border-stone-200 p-4">
        <Link href="/admin/nalog" className="block truncate text-sm font-medium text-stone-800 hover:underline">{user.name}</Link>
        <p className="truncate text-xs text-stone-500">{user.email} · {user.roleLabel}</p>
        <div className="mt-3 flex gap-2">
          <Link href="/" target="_blank" className="a-btn-secondary flex-1 px-2 py-1.5 text-xs">Pogledaj sajt</Link>
          <form action={logout} className="flex-1">
            <button className="a-btn-secondary w-full px-2 py-1.5 text-xs">Odjava</button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 font-sans text-stone-800">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-60 border-r border-stone-200 bg-white lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} aria-label="Zatvori meni" />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">
            <button onClick={() => setOpen(false)} className="absolute right-2 top-4 p-2" aria-label="Zatvori"><CloseIcon /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pl-60">
        <header className="no-print sticky top-0 z-40 flex h-14 items-center justify-between border-b border-stone-200 bg-white/90 px-4 backdrop-blur lg:px-8">
          <button className="p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Meni"><MenuIcon /></button>
          <div className="flex-1" />
          <Notifications />
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

function Notifications() {
  const router = useRouter();
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<Notif | null>(null);
  const lastSeen = useRef<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (!r.ok) return;
      const d: { items: Notif[]; unread: number } = await r.json();
      setItems(d.items);
      setUnread(d.unread);
      const newest = d.items[0];
      if (newest && lastSeen.current && newest.id !== lastSeen.current && !newest.read) {
        setToast(newest);
        router.refresh();
        setTimeout(() => setToast(null), 8000);
      }
      if (newest) lastSeen.current = newest.id;
      else lastSeen.current = "none";
    } catch {}
  }, [router]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  const markAll = async () => {
    await fetch("/api/admin/notifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ all: true }) });
    load();
  };

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="relative rounded-full p-2 hover:bg-stone-100" aria-label={`Obaveštenja (${unread} nepročitanih)`}>
        <BellIcon />
        {unread > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <p className="text-sm font-medium">Obaveštenja</p>
            {unread > 0 && <button onClick={markAll} className="text-xs text-stone-500 hover:underline">Označi sve kao pročitano</button>}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-6 text-center text-sm text-stone-500">Nema obaveštenja.</li>}
            {items.map((n) => (
              <li key={n.id} className={`border-b border-stone-100 ${n.read ? "" : "bg-blush-100/60"}`}>
                <Link
                  href={n.link || "/admin"}
                  className="block px-4 py-3 hover:bg-stone-50"
                  onClick={() => {
                    setOpen(false);
                    fetch("/api/admin/notifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: n.id }) }).then(load);
                  }}
                >
                  <p className="text-sm font-medium">{n.title}</p>
                  {n.body && <p className="text-xs text-stone-500">{n.body}</p>}
                  <p className="mt-0.5 text-[11px] text-stone-400">{new Date(n.createdAt).toLocaleString("sr-Latn-RS")}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {toast && (
        <Link href={toast.link || "/admin"} onClick={() => setToast(null)} className="fixed bottom-6 right-6 z-50 w-80 rounded-xl border border-stone-200 bg-white p-4 shadow-2xl">
          <p className="text-xs uppercase tracking-wide text-champagne-600">Novo</p>
          <p className="mt-1 font-medium">{toast.title}</p>
          {toast.body && <p className="text-sm text-stone-500">{toast.body}</p>}
        </Link>
      )}
    </div>
  );
}
