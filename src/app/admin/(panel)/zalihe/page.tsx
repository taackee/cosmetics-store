import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { Notice, PageHeader, StatCard } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { adjustStock } from "./actions";

export const metadata = { title: "Zalihe" };

const REASON_LABELS: Record<string, string> = {
  INITIAL: "Početno stanje",
  ADJUSTMENT: "Ručna izmena",
  RESTOCK: "Prijem robe",
  ORDER: "Porudžbina",
  ORDER_CANCELLED: "Otkazana porudžbina",
  RETURN: "Povrat",
  CORRECTION: "Korekcija (popis)",
};

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ msg?: string; filter?: string }> }) {
  await requireAdmin();
  const { msg, filter } = await searchParams;
  const [variants, history] = await Promise.all([
    db.productVariant.findMany({
      where: { product: { status: { not: "ARCHIVED" } } },
      include: { product: { select: { id: true, name: true, status: true } } },
      orderBy: [{ stock: "asc" }],
    }),
    db.stockMovement.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { variant: { include: { product: { select: { name: true } } } }, adminUser: { select: { name: true } } },
    }),
  ]);
  const out = variants.filter((v) => v.stock <= 0);
  const low = variants.filter((v) => v.stock > 0 && v.stock <= v.lowStockAt);
  const shown = filter === "low" ? [...out, ...low] : variants;

  return (
    <>
      <PageHeader title="Zalihe" description="Stanje se automatski umanjuje pri svakoj porudžbini i vraća pri otkazivanju." />
      {msg && <div className="mb-4"><Notice tone={msg.startsWith("Greška") ? "error" : "success"}>{msg}</Notice></div>}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <StatCard label="Ukupno varijanti" value={variants.length} />
        <StatCard label="Niska zaliha" value={low.length} tone={low.length ? "warn" : undefined} />
        <StatCard label="Nema na stanju" value={out.length} tone={out.length ? "warn" : undefined} />
      </div>
      <div className="mb-3 flex gap-2 text-xs">
        <Link href="/admin/zalihe" className={`rounded-full border px-3 py-1 ${filter !== "low" ? "border-cocoa-600 bg-cocoa-600 text-white" : "border-stone-300 bg-white"}`}>Sve</Link>
        <Link href="/admin/zalihe?filter=low" className={`rounded-full border px-3 py-1 ${filter === "low" ? "border-cocoa-600 bg-cocoa-600 text-white" : "border-stone-300 bg-white"}`}>Samo niske i rasprodate</Link>
      </div>

      <div className="a-card overflow-x-auto">
        <table className="a-table">
          <thead>
            <tr><th>Proizvod</th><th>Šifra</th><th className="text-right">Stanje</th><th>Status</th><th>Izmena zalihe</th></tr>
          </thead>
          <tbody>
            {shown.map((v) => (
              <tr key={v.id} id={`v-${v.id}`}>
                <td>
                  <Link href={`/admin/proizvodi/${v.product.id}`} className="font-medium hover:underline">{v.product.name}</Link>
                  {v.name !== "Standard" && <p className="text-xs text-stone-500">{v.name}</p>}
                </td>
                <td className="text-xs text-stone-500">{v.sku}</td>
                <td className="text-right text-lg font-semibold tabular-nums">{v.stock}</td>
                <td>
                  {v.stock <= 0 ? <span className="badge bg-rose-100 text-rose-800">Nema na stanju</span> : v.stock <= v.lowStockAt ? <span className="badge bg-amber-100 text-amber-800">Niska zaliha</span> : <span className="badge bg-emerald-100 text-emerald-800">U redu</span>}
                </td>
                <td>
                  <form action={adjustStock.bind(null, v.id)} className="flex flex-wrap items-center gap-1.5">
                    <select name="mode" className="a-input w-auto py-1 text-xs" aria-label="Vrsta izmene">
                      <option value="add">Dodaj +</option>
                      <option value="remove">Oduzmi −</option>
                      <option value="set">Postavi na</option>
                    </select>
                    <input name="amount" type="number" min={0} required className="a-input w-20 py-1 text-xs" aria-label="Količina" />
                    <select name="reason" className="a-input w-auto py-1 text-xs" aria-label="Razlog">
                      <option value="RESTOCK">Prijem robe</option>
                      <option value="CORRECTION">Korekcija (popis)</option>
                      <option value="ADJUSTMENT">Ručna izmena</option>
                      <option value="RETURN">Povrat</option>
                    </select>
                    <input name="note" placeholder="Napomena" className="a-input w-32 py-1 text-xs" aria-label="Napomena" />
                    <SubmitButton className="a-btn-secondary py-1 text-xs" pendingText="…">Sačuvaj</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 mt-8 font-medium">Istorija zaliha (poslednjih 40)</h2>
      <div className="a-card overflow-x-auto">
        <table className="a-table">
          <thead><tr><th>Datum</th><th>Proizvod</th><th className="text-right">Promena</th><th className="text-right">Novo stanje</th><th>Razlog</th><th>Napomena</th><th>Korisnik</th></tr></thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.id}>
                <td className="whitespace-nowrap text-xs">{formatDate(h.createdAt, true)}</td>
                <td>{h.variant.product.name}{h.variant.name !== "Standard" && <span className="text-stone-500"> · {h.variant.name}</span>}</td>
                <td className={`text-right tabular-nums ${h.change < 0 ? "text-rose-700" : "text-emerald-700"}`}>{h.change > 0 ? `+${h.change}` : h.change}</td>
                <td className="text-right tabular-nums">{h.stockAfter}</td>
                <td>{REASON_LABELS[h.reason]}</td>
                <td className="text-xs">{h.orderId ? <Link href={`/admin/porudzbine/${h.orderId}`} className="hover:underline">{h.note}</Link> : h.note}</td>
                <td className="text-xs text-stone-500">{h.adminUser?.name ?? (h.reason === "ORDER" ? "Sajt" : "—")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
