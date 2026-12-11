import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { EmptyState, PageHeader, Pagination } from "@/components/admin/ui";

export const metadata = { title: "Kupci" };
const PER = 30;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin();
  const { q, page: pg } = await searchParams;
  const page = Math.max(1, Number(pg) || 1);
  const where: Prisma.CustomerWhereInput = q
    ? { OR: [{ firstName: { contains: q, mode: "insensitive" } }, { lastName: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] }
    : {};
  const [customers, total] = await Promise.all([
    db.customer.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.customer.count({ where }),
  ]);
  const ids = customers.map((c) => c.id);
  const agg = ids.length
    ? await db.order.groupBy({ by: ["customerId"], where: { customerId: { in: ids }, status: { notIn: ["CANCELLED"] } }, _count: true, _sum: { total: true }, _max: { createdAt: true } })
    : [];
  const byId = new Map(agg.map((a) => [a.customerId, a]));

  return (
    <>
      <PageHeader title="Kupci" description={`${total} kupaca — kupac se automatski dodaje pri prvoj porudžbini.`} />
      <form className="a-card mb-4 flex gap-3 p-4" action="/admin/kupci">
        <input name="q" defaultValue={q} placeholder="Ime, email ili telefon" className="a-input max-w-sm" aria-label="Pretraga" />
        <button className="a-btn-secondary">Traži</button>
      </form>
      <div className="a-card overflow-hidden">
        {customers.length === 0 ? (
          <EmptyState title="Još nema kupaca" />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead><tr><th>Ime</th><th>Email</th><th>Telefon</th><th className="text-right">Porudžbine</th><th className="text-right">Ukupno potrošeno</th><th>Poslednja porudžbina</th></tr></thead>
              <tbody>
                {customers.map((c) => {
                  const a = byId.get(c.id);
                  return (
                    <tr key={c.id} className="hover:bg-stone-50">
                      <td><Link href={`/admin/kupci/${c.id}`} className="font-medium hover:underline">{c.firstName} {c.lastName}</Link></td>
                      <td>{c.email}</td>
                      <td className="whitespace-nowrap">{c.phone}</td>
                      <td className="text-right tabular-nums">{a?._count ?? 0}</td>
                      <td className="text-right tabular-nums">{formatPrice(a?._sum.total ?? 0)}</td>
                      <td>{a?._max.createdAt ? formatDate(a._max.createdAt) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER)} makeHref={(p) => `/admin/kupci?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`} />
      </div>
    </>
  );
}
