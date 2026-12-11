import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getStats, resolveRange } from "@/lib/analytics";
import { formatDate, formatPrice, PAYMENT_METHOD_LABELS } from "@/lib/format";
import { isEmailConfigured } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { BarChart, EmptyState, Notice, OrderStatusBadge, PageHeader, PaymentStatusBadge, RangeFilter, StatCard } from "@/components/admin/ui";

export const metadata = { title: "Pregled" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const { range, start, end, label } = resolveRange(sp.range, sp.from, sp.to);
  const [stats, recent, lowStock, totalCustomers, s, sampleCount] = await Promise.all([
    getStats(start, end),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.productVariant.findMany({
      where: { active: true, product: { status: "ACTIVE" } },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { stock: "asc" },
      take: 50,
    }),
    db.customer.count(),
    getSettings(),
    db.product.count({ where: { isSampleData: true, status: "ACTIVE" } }),
  ]);
  const low = lowStock.filter((v) => v.stock <= v.lowStockAt).slice(0, 8);
  const pending = (stats.byStatus.NEW ?? 0) + (stats.byStatus.CONFIRMED ?? 0) + (stats.byStatus.PROCESSING ?? 0);
  const completed = stats.byStatus.DELIVERED ?? 0;
  const cancelled = stats.byStatus.CANCELLED ?? 0;

  return (
    <>
      <PageHeader title="Pregled poslovanja" description={`Period: ${label} (${formatDate(start)} – ${formatDate(new Date(end.getTime() - 1))})`} />
      <div className="mb-6 space-y-2">
        {!isEmailConfigured() && <Notice tone="warn">Email nije podešen — kupci i vi ne dobijate email obaveštenja. Pogledajte <Link className="underline" href="/admin/podesavanja?tab=integracije">Podešavanja → Integracije</Link>.</Notice>}
        {sampleCount > 0 && <Notice tone="info">Na sajtu je {sampleCount} primer-proizvoda. Zamenite ih stvarnim proizvodima u sekciji <Link className="underline" href="/admin/proizvodi">Proizvodi</Link>.</Notice>}
        {s.brand.name.includes("[BRAND NAME]") && <Notice tone="info">Naziv brenda još nije podešen. Promenite ga u <Link className="underline" href="/admin/sadrzaj?tab=brend">Sadržaj sajta → Brend</Link>.</Notice>}
      </div>
      <RangeFilter basePath="/admin" range={range} from={sp.from} to={sp.to} />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Neto prihod" value={formatPrice(stats.netRevenue)} hint="Bez otkazanih i refundiranih, uklj. dostavu" />
        <StatCard label="Porudžbine" value={stats.orderCount} hint={`${stats.validCount} važećih`} />
        <StatCard label="Prosečna porudžbina" value={formatPrice(stats.aov)} />
        <StatCard label="Kupci (ukupno)" value={totalCustomers} hint={`${stats.customers} kupovalo u periodu`} />
        <StatCard label="Na čekanju" value={pending} tone={pending ? "warn" : undefined} hint="Nove, potvrđene, u pripremi" />
        <StatCard label="Završene" value={completed} tone="good" hint="Isporučene" />
        <StatCard label="Otkazane" value={cancelled} />
        <StatCard label="Naplaćeno" value={formatPrice(stats.collected)} hint="Porudžbine sa statusom „Plaćeno“" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="a-card p-5">
          <p className="mb-4 text-sm font-medium">Prihod {stats.monthly ? "po mesecima" : "po danima"}</p>
          <BarChart data={stats.series.map((x) => ({ key: x.key, value: x.revenue }))} />
        </div>
        <div className="a-card p-5">
          <p className="mb-4 text-sm font-medium">Broj porudžbina</p>
          <BarChart data={stats.series.map((x) => ({ key: x.key, value: x.orders }))} format="count" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="a-card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <p className="text-sm font-medium">Najnovije porudžbine</p>
            <Link href="/admin/porudzbine" className="text-xs text-stone-500 hover:underline">Sve porudžbine →</Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="Još nema porudžbina" text="Kada kupac poruči, porudžbina će se odmah pojaviti ovde." />
          ) : (
            <div className="overflow-x-auto">
              <table className="a-table">
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id} className="hover:bg-stone-50">
                      <td><Link href={`/admin/porudzbine/${o.id}`} className="font-medium hover:underline">#{o.number}</Link><p className="text-xs text-stone-500">{formatDate(o.createdAt, true)}</p></td>
                      <td>{o.firstName} {o.lastName}<p className="text-xs text-stone-500">{PAYMENT_METHOD_LABELS[o.paymentMethod]}</p></td>
                      <td className="tabular-nums">{formatPrice(o.total)}</td>
                      <td><OrderStatusBadge status={o.status} /></td>
                      <td><PaymentStatusBadge status={o.paymentStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="a-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <p className="text-sm font-medium">Niske zalihe</p>
            <Link href="/admin/zalihe" className="text-xs text-stone-500 hover:underline">Zalihe →</Link>
          </div>
          {low.length === 0 ? (
            <EmptyState title="Sve zalihe su u redu" />
          ) : (
            <ul className="divide-y divide-stone-100">
              {low.map((v) => (
                <li key={v.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <Link href={`/admin/proizvodi/${v.product.id}`} className="hover:underline">
                    {v.product.name}
                    {v.name !== "Standard" && <span className="text-stone-500"> · {v.name}</span>}
                  </Link>
                  <span className={`badge ${v.stock <= 0 ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>{v.stock <= 0 ? "Nema" : `${v.stock} kom`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
