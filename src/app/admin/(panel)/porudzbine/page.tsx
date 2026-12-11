import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { orderWhere, type OrderFilters } from "@/lib/admin-queries";
import { formatDate, formatPrice, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/format";
import { EmptyState, OrderStatusBadge, PageHeader, Pagination, PaymentStatusBadge } from "@/components/admin/ui";

export const metadata = { title: "Porudžbine" };
const PER_PAGE = 25;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<OrderFilters> }) {
  await requireAdmin();
  const f = await searchParams;
  const page = Math.max(1, Number(f.page) || 1);
  const where = orderWhere(f);
  const [orders, total, statusCounts] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE, include: { _count: { select: { items: true } } } }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const qs = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, ...extra })) if (v) p.set(k, v);
    return p.toString();
  };
  const exportQs = qs({ page: undefined });

  return (
    <>
      <PageHeader
        title="Porudžbine"
        description={`${total} porudžbina`}
        actions={<a href={`/api/admin/orders/export?${exportQs}`} className="a-btn-secondary">Izvezi CSV</a>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/admin/porudzbine" className={`rounded-full border px-3 py-1 text-xs ${!f.status ? "border-cocoa-600 bg-cocoa-600 text-white" : "border-stone-300 bg-white"}`}>Sve</Link>
        {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => {
          const c = statusCounts.find((s) => s.status === k)?._count ?? 0;
          return (
            <Link key={k} href={`/admin/porudzbine?${qs({ status: k, page: undefined })}`} className={`rounded-full border px-3 py-1 text-xs ${f.status === k ? "border-cocoa-600 bg-cocoa-600 text-white" : "border-stone-300 bg-white"}`}>
              {label} <span className="opacity-60">{c}</span>
            </Link>
          );
        })}
      </div>

      <form className="a-card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6" action="/admin/porudzbine">
        <input name="q" defaultValue={f.q} placeholder="Broj, ime, telefon ili email" className="a-input lg:col-span-2" aria-label="Pretraga" />
        <select name="status" defaultValue={f.status ?? ""} className="a-input" aria-label="Status porudžbine">
          <option value="">Svi statusi</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="payment" defaultValue={f.payment ?? ""} className="a-input" aria-label="Status plaćanja">
          <option value="">Sva plaćanja</option>
          {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <div className="flex gap-2 lg:col-span-2">
          <input type="date" name="from" defaultValue={f.from} className="a-input" aria-label="Od" />
          <input type="date" name="to" defaultValue={f.to} className="a-input" aria-label="Do" />
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
          <button className="a-btn-primary">Filtriraj</button>
          <Link href="/admin/porudzbine" className="a-btn-secondary">Poništi</Link>
        </div>
      </form>

      <div className="a-card overflow-hidden">
        {orders.length === 0 ? (
          <EmptyState title="Nema porudžbina" text={Object.keys(f).length ? "Nijedna porudžbina ne odgovara filterima." : "Porudžbine sa sajta pojaviće se ovde."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Porudžbina</th><th>Kupac</th><th>Datum</th><th className="text-right">Iznos</th><th>Plaćanje</th><th>Status plaćanja</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className={`hover:bg-stone-50 ${o.status === "NEW" ? "bg-blush-100/40" : ""}`}>
                    <td><Link href={`/admin/porudzbine/${o.id}`} className="font-medium text-stone-900 hover:underline">#{o.number}</Link><p className="text-xs text-stone-500">{o._count.items} stavki</p></td>
                    <td>{o.firstName} {o.lastName}<p className="text-xs text-stone-500">{o.phone}</p></td>
                    <td className="whitespace-nowrap">{formatDate(o.createdAt, true)}</td>
                    <td className="text-right tabular-nums">{formatPrice(o.total)}</td>
                    <td>{PAYMENT_METHOD_LABELS[o.paymentMethod]}</td>
                    <td><PaymentStatusBadge status={o.paymentStatus} /></td>
                    <td><OrderStatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} makeHref={(p) => `/admin/porudzbine?${qs({ page: String(p) })}`} />
      </div>
    </>
  );
}
