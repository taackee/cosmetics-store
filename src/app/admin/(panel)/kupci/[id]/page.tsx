import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatPrice, PAYMENT_METHOD_LABELS } from "@/lib/format";
import { OrderStatusBadge, PageHeader, PaymentStatusBadge, StatCard } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";

export const metadata = { title: "Kupac" };

async function saveCustomerNote(customerId: string, fd: FormData) {
  "use server";
  await requireAdmin();
  const note = z.string().trim().max(3000).parse(fd.get("note") ?? "");
  await db.customer.update({ where: { id: customerId }, data: { note: note || null } });
  revalidatePath(`/admin/kupci/${customerId}`);
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const c = await db.customer.findUnique({ where: { id }, include: { orders: { orderBy: { createdAt: "desc" } } } });
  if (!c) notFound();
  const valid = c.orders.filter((o) => o.status !== "CANCELLED");
  const spent = valid.reduce((a, o) => a + o.total, 0);
  const last = c.orders[0];
  const addr = last ? `${last.street} ${last.streetNumber}${last.apartment ? `, ${last.apartment}` : ""}, ${last.postalCode} ${last.city}` : "—";

  return (
    <>
      <Link href="/admin/kupci" className="text-sm text-stone-500 hover:underline">← Kupci</Link>
      <PageHeader title={`${c.firstName} ${c.lastName}`} description={`Kupac od ${formatDate(c.createdAt)}`} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Porudžbine" value={valid.length} />
        <StatCard label="Ukupno potrošeno" value={formatPrice(spent)} />
        <StatCard label="Prosečna porudžbina" value={formatPrice(valid.length ? Math.round(spent / valid.length) : 0)} />
        <StatCard label="Poslednja porudžbina" value={last ? formatDate(last.createdAt) : "—"} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="a-card overflow-hidden lg:col-span-2">
          <p className="border-b border-stone-100 px-4 py-3 text-sm font-medium">Istorija porudžbina</p>
          <table className="a-table">
            <tbody>
              {c.orders.map((o) => (
                <tr key={o.id} className="hover:bg-stone-50">
                  <td><Link href={`/admin/porudzbine/${o.id}`} className="font-medium hover:underline">#{o.number}</Link></td>
                  <td>{formatDate(o.createdAt, true)}</td>
                  <td className="tabular-nums">{formatPrice(o.total)}</td>
                  <td className="text-xs">{PAYMENT_METHOD_LABELS[o.paymentMethod]}</td>
                  <td><PaymentStatusBadge status={o.paymentStatus} /></td>
                  <td><OrderStatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-6">
          <div className="a-card space-y-1 p-5 text-sm">
            <p className="text-xs font-medium uppercase text-stone-500">Kontakt</p>
            <p><a href={`mailto:${c.email}`} className="hover:underline">{c.email}</a></p>
            <p><a href={`tel:${c.phone.replace(/\s/g, "")}`} className="hover:underline">{c.phone}</a></p>
            <p className="pt-2 text-xs font-medium uppercase text-stone-500">Poslednja adresa</p>
            <p>{addr}</p>
          </div>
          <form action={saveCustomerNote.bind(null, c.id)} className="a-card space-y-3 p-5">
            <label className="a-label" htmlFor="note">Interna beleška o kupcu</label>
            <textarea id="note" name="note" rows={4} defaultValue={c.note ?? ""} className="a-input" />
            <SubmitButton className="a-btn-secondary">Sačuvaj belešku</SubmitButton>
          </form>
        </div>
      </div>
    </>
  );
}
