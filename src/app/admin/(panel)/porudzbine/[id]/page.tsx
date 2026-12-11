import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isEmailConfigured, TEMPLATE_LABELS } from "@/lib/email";
import { formatDate, formatPrice, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/format";
import { Notice, OrderStatusBadge, PageHeader, PaymentStatusBadge } from "@/components/admin/ui";
import { PrintButton, SubmitButton } from "@/components/admin/SubmitButton";
import { resendOrderEmail, saveInternalNote, updateOrderCustomer, updateOrderStatus, updatePaymentStatus } from "../actions";

export const metadata = { title: "Porudžbina" };

export default async function OrderDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { msg } = await searchParams;
  const [o, s] = await Promise.all([
    db.order.findUnique({
      where: { id },
      include: { items: true, events: { orderBy: { createdAt: "desc" }, include: { adminUser: { select: { name: true } } } }, customer: { include: { _count: { select: { orders: true } } } } },
    }),
    getSettings(),
  ]);
  if (!o) notFound();
  const emailOk = isEmailConfigured();

  return (
    <>
      <div className="no-print mb-3">
        <Link href="/admin/porudzbine" className="text-sm text-stone-500 hover:underline">← Porudžbine</Link>
      </div>
      <PageHeader
        title={`Porudžbina #${o.number}`}
        description={`Primljena ${formatDate(o.createdAt, true)}`}
        actions={<PrintButton />}
      />
      {msg && <div className="no-print mb-4"><Notice tone={msg.startsWith("Greška") || msg.includes("NIJE") ? "warn" : "success"}>{msg}</Notice></div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Items */}
          <section className="a-card overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-4 py-3">
              <OrderStatusBadge status={o.status} />
              <PaymentStatusBadge status={o.paymentStatus} />
              <span className="text-sm text-stone-500">· {PAYMENT_METHOD_LABELS[o.paymentMethod]}</span>
            </div>
            <table className="a-table">
              <thead>
                <tr><th>Proizvod</th><th>Šifra</th><th className="text-right">Cena</th><th className="text-right">Kol.</th><th className="text-right">Ukupno</th></tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      {i.productId ? <Link href={`/admin/proizvodi/${i.productId}`} className="hover:underline">{i.productName}</Link> : i.productName}
                      {i.variantName && <p className="text-xs text-stone-500">{i.variantName}</p>}
                    </td>
                    <td className="text-xs text-stone-500">{i.sku}</td>
                    <td className="text-right tabular-nums">{formatPrice(i.unitPrice)}</td>
                    <td className="text-right tabular-nums">{i.quantity}</td>
                    <td className="text-right tabular-nums">{formatPrice(i.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="space-y-1 px-4 py-4 text-sm">
              <div className="flex justify-between"><dt>Međuzbir</dt><dd className="tabular-nums">{formatPrice(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt>Popust {o.couponCode && <span className="badge bg-stone-100">{o.couponCode}</span>}</dt><dd className="tabular-nums">−{formatPrice(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Dostava</dt><dd className="tabular-nums">{formatPrice(o.shippingFee)}</dd></div>
              {o.vatAmount > 0 && <div className="flex justify-between text-stone-500"><dt>Uključen PDV</dt><dd className="tabular-nums">{formatPrice(o.vatAmount)}</dd></div>}
              <div className="flex justify-between border-t border-stone-100 pt-2 text-base font-semibold"><dt>Ukupno za naplatu</dt><dd className="tabular-nums">{formatPrice(o.total)}</dd></div>
              {o.amountPaid > 0 && <div className="flex justify-between text-emerald-700"><dt>Uplaćeno</dt><dd className="tabular-nums">{formatPrice(o.amountPaid)}</dd></div>}
            </dl>
          </section>

          {/* Customer & delivery */}
          <section className="a-card p-5">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase text-stone-500">Kupac</p>
                <p className="mt-1 font-medium">{o.firstName} {o.lastName}</p>
                <p className="text-sm"><a href={`tel:${o.phone.replace(/\s/g, "")}`} className="hover:underline">{o.phone}</a></p>
                <p className="text-sm"><a href={`mailto:${o.email}`} className="hover:underline">{o.email}</a></p>
                {o.customer && (
                  <Link href={`/admin/kupci/${o.customer.id}`} className="no-print mt-1 inline-block text-xs text-stone-500 hover:underline">
                    Profil kupca ({o.customer._count.orders} porudžbina) →
                  </Link>
                )}
              </div>
              <div>
                <p className="text-xs font-medium uppercase text-stone-500">Adresa za dostavu</p>
                <p className="mt-1">{o.street} {o.streetNumber}{o.apartment && `, ${o.apartment}`}</p>
                <p>{o.postalCode} {o.city}</p>
                {o.deliveryNote && <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-sm text-amber-900">Napomena: {o.deliveryNote}</p>}
              </div>
            </div>
            <details className="no-print mt-5 border-t border-stone-100 pt-4">
              <summary className="cursor-pointer text-sm font-medium text-stone-700">Izmeni podatke kupca i adresu</summary>
              <form action={updateOrderCustomer.bind(null, o.id)} className="mt-4 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ["firstName", "Ime", o.firstName],
                    ["lastName", "Prezime", o.lastName],
                    ["phone", "Telefon", o.phone],
                    ["email", "Email", o.email],
                    ["city", "Grad", o.city],
                    ["postalCode", "Poštanski broj", o.postalCode],
                    ["street", "Ulica", o.street],
                    ["streetNumber", "Broj", o.streetNumber],
                    ["apartment", "Sprat / stan", o.apartment ?? ""],
                  ] as const
                ).map(([n, l, v]) => (
                  <div key={n}>
                    <label className="a-label" htmlFor={`c-${n}`}>{l}</label>
                    <input id={`c-${n}`} name={n} defaultValue={v} className="a-input" />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <label className="a-label" htmlFor="c-note">Napomena za dostavu</label>
                  <textarea id="c-note" name="deliveryNote" defaultValue={o.deliveryNote ?? ""} rows={2} className="a-input" />
                </div>
                <div><SubmitButton>Sačuvaj izmene</SubmitButton></div>
              </form>
            </details>
          </section>

          {/* History */}
          <section className="a-card no-print p-5">
            <p className="mb-3 text-sm font-medium">Istorija porudžbine</p>
            <ol className="space-y-3 border-l border-stone-200 pl-4">
              {o.events.map((e) => (
                <li key={e.id} className="text-sm">
                  <p>{e.message}</p>
                  <p className="text-xs text-stone-500">{formatDate(e.createdAt, true)}{e.adminUser && ` · ${e.adminUser.name}`}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Right column: actions */}
        <div className="no-print space-y-6">
          <section className="a-card p-5">
            <p className="mb-3 text-sm font-medium">Status porudžbine</p>
            <form action={updateOrderStatus.bind(null, o.id)} className="space-y-3">
              <select name="status" defaultValue={o.status} className="a-input" aria-label="Status porudžbine">
                {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="notify" defaultChecked={emailOk && s.notifications.sendCustomerEmails} className="mt-0.5" />
                <span>Obavesti kupca emailom (potvrđena / u pripremi / poslata / otkazana){!emailOk && <span className="block text-xs text-amber-700">Email nije podešen — poruka neće biti poslata.</span>}</span>
              </label>
              {!o.stockRestored && (
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="restock" defaultChecked className="mt-0.5" />
                  <span>Pri otkazivanju/povratu vrati proizvode na zalihe</span>
                </label>
              )}
              <SubmitButton className="a-btn-primary w-full">Sačuvaj status</SubmitButton>
            </form>
          </section>

          <section className="a-card p-5">
            <p className="mb-3 text-sm font-medium">Plaćanje</p>
            <form action={updatePaymentStatus.bind(null, o.id)} className="space-y-3">
              <select name="paymentStatus" defaultValue={o.paymentStatus} className="a-input" aria-label="Status plaćanja">
                {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <div>
                <label className="a-label" htmlFor="amountPaid">Uplaćen iznos (za delimično plaćanje)</label>
                <input id="amountPaid" name="amountPaid" inputMode="numeric" defaultValue={o.amountPaid || ""} className="a-input" />
              </div>
              <div>
                <label className="a-label" htmlFor="ref">Referenca uplate (opciono)</label>
                <input id="ref" name="paymentReference" defaultValue={o.paymentReference ?? ""} className="a-input" />
              </div>
              <SubmitButton className="a-btn-primary w-full">Sačuvaj plaćanje</SubmitButton>
            </form>
          </section>

          <section className="a-card p-5">
            <p className="mb-3 text-sm font-medium">Interna napomena</p>
            <form action={saveInternalNote.bind(null, o.id)} className="space-y-3">
              <textarea name="internalNote" defaultValue={o.internalNote ?? ""} rows={4} className="a-input" placeholder="Vidljivo samo administratorima" />
              <SubmitButton className="a-btn-secondary w-full">Sačuvaj napomenu</SubmitButton>
            </form>
          </section>

          <section className="a-card p-5">
            <p className="mb-3 text-sm font-medium">Pošalji email kupcu</p>
            {!emailOk && <p className="mb-3 text-xs text-amber-700">Email nije podešen. Pogledajte Podešavanja → Integracije.</p>}
            <form action={resendOrderEmail.bind(null, o.id)} className="flex gap-2">
              <select name="template" className="a-input" aria-label="Šablon">
                {Object.entries(TEMPLATE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <SubmitButton className="a-btn-secondary shrink-0" pendingText="…">Pošalji</SubmitButton>
            </form>
          </section>
        </div>
      </div>

      {o.internalNote && <p className="mt-6 hidden text-sm print:block">Napomena: {o.internalNote}</p>}
    </>
  );
}
