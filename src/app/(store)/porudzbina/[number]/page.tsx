import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { timingSafeEqual } from "crypto";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate, formatPrice, PAYMENT_METHOD_LABELS } from "@/lib/format";
import { CheckIcon } from "@/components/icons";
import { PurchaseTracker } from "@/components/store/PurchaseTracker";

export const metadata: Metadata = { title: "Potvrda porudžbine", robots: { index: false } };

function safeEq(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export default async function OrderConfirmationPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> }) {
  const { number } = await params;
  const { t = "" } = await searchParams;
  const order = await db.order.findUnique({ where: { number }, include: { items: true } });
  // The secret token in the URL protects customer data from enumeration.
  if (!order || !safeEq(order.accessToken, t)) notFound();
  const s = await getSettings();

  return (
    <div className="container-x max-w-3xl py-14 md:py-20">
      <PurchaseTracker orderId={order.id} />
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush-200 text-champagne-600">
          <CheckIcon width={30} height={30} />
        </div>
        <p className="eyebrow mt-6">Porudžbina #{order.number}</p>
        <h1 className="mt-3 text-5xl">Hvala vam, {order.firstName}!</h1>
        <p className="mx-auto mt-4 max-w-lg text-cocoa-500">
          Vaša porudžbina je uspešno primljena. Uskoro je pripremamo sa puno pažnje — a vaš novi ritual stiže na vaša vrata.
        </p>
      </div>

      {order.paymentMethod === "BANK_TRANSFER" && (
        <div className="mt-10 rounded-2xl border border-champagne-300 bg-white/70 p-6">
          <h2 className="text-2xl">Podaci za uplatu</h2>
          <dl className="mt-4 grid gap-2 text-[15px] sm:grid-cols-[180px_1fr]">
            <dt className="text-cocoa-400">Primalac</dt><dd>{s.payments.bankAccountHolder}</dd>
            {s.payments.bankName && (<><dt className="text-cocoa-400">Banka</dt><dd>{s.payments.bankName}</dd></>)}
            <dt className="text-cocoa-400">Broj računa</dt><dd className="font-medium">{s.payments.bankAccountNumber || "— biće vam poslat emailom —"}</dd>
            <dt className="text-cocoa-400">Poziv na broj</dt><dd>{order.number}</dd>
            <dt className="text-cocoa-400">Iznos</dt><dd className="font-medium">{formatPrice(order.total)}</dd>
          </dl>
          <p className="mt-4 text-sm text-cocoa-500">Porudžbinu šaljemo nakon što uplata bude evidentirana.</p>
        </div>
      )}

      <div className="card mt-10 p-6 md:p-8">
        <div className="grid gap-6 text-[15px] sm:grid-cols-2">
          <div>
            <p className="eyebrow mb-2">Dostava na adresu</p>
            <p>{order.firstName} {order.lastName}</p>
            <p>{order.street} {order.streetNumber}{order.apartment ? `, ${order.apartment}` : ""}</p>
            <p>{order.postalCode} {order.city}</p>
            <p className="mt-1 text-cocoa-400">{order.phone}</p>
          </div>
          <div>
            <p className="eyebrow mb-2">Detalji</p>
            <p>Datum: {formatDate(order.createdAt, true)}</p>
            <p>Plaćanje: {PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
            <p>Email: {order.email}</p>
          </div>
        </div>
        <ul className="mt-8 divide-y divide-cream-300 border-y border-cream-300">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3 text-[15px]">
              <span>{i.productName}{i.variantName ? ` — ${i.variantName}` : ""} <span className="text-cocoa-400">× {i.quantity}</span></span>
              <span>{formatPrice(i.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 text-[15px]">
          <div className="flex justify-between"><dt>Međuzbir</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between"><dt>Popust {order.couponCode && `(${order.couponCode})`}</dt><dd>−{formatPrice(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Dostava</dt><dd>{order.shippingFee ? formatPrice(order.shippingFee) : "Besplatna"}</dd></div>
          <div className="flex justify-between border-t border-cream-300 pt-3 text-xl"><dt>Ukupno</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>
      </div>

      <p className="mt-8 text-center text-sm text-cocoa-500">
        Pitanja? Pišite nam na <a href={`mailto:${s.contact.email}`} className="link-underline">{s.contact.email}</a> i navedite broj porudžbine.
      </p>
      <div className="mt-8 text-center">
        <Link href="/shop" className="btn-outline">Nastavi kupovinu</Link>
      </div>
    </div>
  );
}
