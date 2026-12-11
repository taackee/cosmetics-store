import { requireAdmin } from "@/lib/auth";
import { getFunnel, getStats, resolveRange } from "@/lib/analytics";
import { formatDate, formatPrice } from "@/lib/format";
import { BarChart, EmptyState, Notice, PageHeader, RangeFilter, StatCard } from "@/components/admin/ui";

export const metadata = { title: "Analitika" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  await requireAdmin("MANAGER");
  const sp = await searchParams;
  const { range, start, end, label } = resolveRange(sp.range, sp.from, sp.to);
  const [st, funnel] = await Promise.all([getStats(start, end), getFunnel(start, end)]);
  const maxRev = Math.max(1, ...st.products.map((p) => p.revenue));
  const steps = [
    { k: "page_view", l: "Posete sajtu (sesije)" },
    { k: "product_view", l: "Pregled proizvoda" },
    { k: "add_to_cart", l: "Dodato u korpu" },
    { k: "checkout_start", l: "Započeto plaćanje" },
    { k: "purchase", l: "Završena kupovina" },
  ] as const;
  const conv = funnel.page_view ? ((funnel.purchase / funnel.page_view) * 100).toFixed(2) : null;

  return (
    <>
      <PageHeader title="Analitika" description={`${label}: ${formatDate(start)} – ${formatDate(new Date(end.getTime() - 1))}`} />
      <RangeFilter basePath="/admin/analitika" range={range} from={sp.from} to={sp.to} />

      <h2 className="mb-3 mt-6 text-sm font-medium uppercase tracking-wide text-stone-500">Finansije</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Bruto prodaja" value={formatPrice(st.grossSales)} hint="Vrednost proizvoda pre popusta (bez otkazanih)" />
        <StatCard label="Popusti" value={`−${formatPrice(st.discounts)}`} hint="Iznos odobrenih kupona" />
        <StatCard label="Refundacije i povraćaji" value={`−${formatPrice(st.refunds)}`} hint="Refundirane i vraćene porudžbine" />
        <StatCard label="Neto prihod" value={formatPrice(st.netRevenue)} hint={`Uklj. dostavu (${formatPrice(st.shipping)})`} />
        <StatCard label="Naplaćeno" value={formatPrice(st.collected)} hint="Porudžbine označene kao plaćene" />
        <StatCard label="Prosečna porudžbina" value={formatPrice(st.aov)} />
        <StatCard
          label="Procenjen bruto profit"
          value={st.estimatedProfit == null ? "—" : formatPrice(st.estimatedProfit)}
          hint={st.estimatedProfit == null ? "Unesite nabavne cene proizvoda" : `Procena na osnovu nabavnih cena (pokrivenost ${Math.round(st.costCoverage * 100)}%), bez troškova dostave, marketinga i poreza`}
        />
        <StatCard label="Broj porudžbina" value={st.orderCount} hint={`${st.validCount} važećih, ${st.byStatus.CANCELLED ?? 0} otkazanih`} />
      </div>
      <div className="mt-3"><Notice tone="info">Prihod nije isto što i profit. „Procenjen bruto profit“ je samo razlika između prodajne i nabavne cene proizvoda i ne uključuje ostale troškove poslovanja.</Notice></div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="a-card p-5"><p className="mb-4 text-sm font-medium">Prihod kroz vreme</p><BarChart data={st.series.map((x) => ({ key: x.key, value: x.revenue }))} /></div>
        <div className="a-card p-5"><p className="mb-4 text-sm font-medium">Porudžbine kroz vreme</p><BarChart data={st.series.map((x) => ({ key: x.key, value: x.orders }))} format="count" /></div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="a-card overflow-hidden lg:col-span-2">
          <p className="border-b border-stone-100 px-4 py-3 text-sm font-medium">Najprodavaniji proizvodi i prihod po proizvodu</p>
          {st.products.length === 0 ? (
            <EmptyState title="Nema prodaje u izabranom periodu" />
          ) : (
            <table className="a-table">
              <thead><tr><th>Proizvod</th><th className="text-right">Prodato kom.</th><th className="text-right">Prihod</th><th className="w-1/3" /></tr></thead>
              <tbody>
                {st.products.slice(0, 15).map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td className="text-right tabular-nums">{p.qty}</td>
                    <td className="text-right tabular-nums">{formatPrice(p.revenue)}</td>
                    <td><div className="h-2 rounded bg-champagne-400/70" style={{ width: `${(p.revenue / maxRev) * 100}%` }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="space-y-6">
          <div className="a-card p-5">
            <p className="mb-3 text-sm font-medium">Novi i povratni kupci</p>
            <div className="flex items-end gap-6">
              <div><p className="text-3xl font-semibold">{st.newCustomers}</p><p className="text-xs text-stone-500">Novi</p></div>
              <div><p className="text-3xl font-semibold">{st.returningCustomers}</p><p className="text-xs text-stone-500">Povratni</p></div>
            </div>
            {st.customers > 0 && (
              <div className="mt-3 flex h-2 overflow-hidden rounded bg-stone-100">
                <div className="bg-champagne-400" style={{ width: `${(st.newCustomers / st.customers) * 100}%` }} />
                <div className="bg-cocoa-600" style={{ width: `${(st.returningCustomers / st.customers) * 100}%` }} />
              </div>
            )}
          </div>
          <div className="a-card p-5">
            <p className="mb-1 text-sm font-medium">Konverzija (levak)</p>
            <p className="mb-3 text-xs text-stone-500">Anonimne sesije na sajtu{conv && ` · stopa konverzije ${conv}%`}</p>
            <ul className="space-y-2">
              {steps.map((s) => (
                <li key={s.k}>
                  <div className="flex justify-between text-xs"><span>{s.l}</span><span className="tabular-nums">{funnel[s.k]}</span></div>
                  <div className="mt-1 h-1.5 rounded bg-stone-100"><div className="h-full rounded bg-cocoa-600/70" style={{ width: `${funnel.page_view ? (funnel[s.k] / funnel.page_view) * 100 : 0}%` }} /></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
