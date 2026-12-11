"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { placeOrder } from "@/app/(store)/actions";
import { formatPrice } from "@/lib/format";
import { track, useCart } from "./cart";
import { useServerCart } from "./useServerCart";
import { MediaOrPlaceholder, motifForCategory } from "./Placeholder";

type Method = { method: "COD" | "BANK_TRANSFER" | "CARD"; label: string; description: string };

export function CheckoutForm({
  methods,
  storeOpen,
  closedMessage,
}: {
  methods: Method[];
  storeOpen: boolean;
  closedMessage: string;
  bank: { holder: string; account: string; bank: string };
}) {
  const router = useRouter();
  const { lines, ready, clear } = useCart();
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | undefined>();
  const { data, loading } = useServerCart(coupon);
  const [payment, setPayment] = useState<Method["method"] | undefined>(methods[0]?.method);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  // One idempotency key per checkout attempt prevents duplicate orders on double-click / retry.
  const idem = useRef<string>("");
  useEffect(() => {
    idem.current = crypto.randomUUID();
    track("checkout_start");
  }, []);

  if (!ready) return <div className="container-x py-24 text-center text-cocoa-400">Učitavanje…</div>;
  if (!lines.length && !done) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-5xl">Korpa je prazna</h1>
        <Link href="/shop" className="btn-primary mt-8">Pogledaj proizvode</Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setErrors({});
    const fd = new FormData(e.currentTarget);
    const payload = {
      idempotencyKey: idem.current,
      firstName: fd.get("firstName"),
      lastName: fd.get("lastName"),
      phone: fd.get("phone"),
      email: fd.get("email"),
      city: fd.get("city"),
      street: fd.get("street"),
      streetNumber: fd.get("streetNumber"),
      apartment: fd.get("apartment"),
      postalCode: fd.get("postalCode"),
      deliveryNote: fd.get("deliveryNote"),
      paymentMethod: payment,
      couponCode: coupon ?? "",
      acceptTerms: fd.get("acceptTerms") === "on",
      items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
    };
    setSubmitting(true);
    try {
      const res = await placeOrder(payload);
      if (res.ok) {
        setDone(true);
        clear(); // only after the order was created successfully
        router.push(res.redirect);
        return;
      }
      setErrors(res.fields ?? {});
      setFormError(res.error);
      const firstField = res.fields && Object.keys(res.fields)[0];
      if (firstField) document.querySelector<HTMLElement>(`[name="${firstField}"]`)?.focus();
      else window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFormError("Veza je prekinuta. Proverite internet i pokušajte ponovo — porudžbina neće biti duplirana.");
    }
    setSubmitting(false);
  }

  return (
    <div className="container-x py-10 md:py-14">
      <h1 className="text-4xl md:text-5xl">Završetak kupovine</h1>
      <p className="mt-2 text-sm text-cocoa-400">Bez registracije — potrebno je samo nekoliko podataka za dostavu.</p>

      {!storeOpen && <p className="mt-6 rounded-xl bg-cocoa-600 px-4 py-3 text-ivory">{closedMessage}</p>}
      {formError && (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{formError}</p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          <fieldset>
            <legend className="font-serif text-2xl">1. Kontakt podaci</legend>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <F errors={errors} name="firstName" label="Ime" auto="given-name" half />
              <F errors={errors} name="lastName" label="Prezime" auto="family-name" half />
              <F errors={errors} name="phone" label="Telefon" type="tel" auto="tel" placeholder="06x xxx xxxx" inputMode="tel" half />
              <F errors={errors} name="email" label="Email" type="email" auto="email" placeholder="ime@primer.rs" inputMode="email" half />
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-serif text-2xl">2. Adresa za dostavu</legend>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <F errors={errors} name="city" label="Grad / mesto" auto="address-level2" half />
              <F errors={errors} name="postalCode" label="Poštanski broj" auto="postal-code" inputMode="numeric" placeholder="11000" half />
              <F errors={errors} name="street" label="Ulica" auto="address-line1" half />
              <F errors={errors} name="streetNumber" label="Broj" half />
              <F errors={errors} name="apartment" label="Sprat / stan" auto="address-line2" optional />
              <div className="sm:col-span-2">
                <label htmlFor="deliveryNote" className="field-label">Napomena za dostavu <span className="font-normal text-cocoa-400">(opciono)</span></label>
                <textarea id="deliveryNote" name="deliveryNote" rows={3} className="field" placeholder="Npr. interfon ne radi, pozovite pre dolaska" />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-serif text-2xl">3. Način plaćanja</legend>
            {methods.length === 0 ? (
              <p className="mt-4 text-sm text-rose-700">Trenutno nijedan način plaćanja nije dostupan.</p>
            ) : (
              <div className="mt-5 space-y-3">
                {methods.map((m) => (
                  <label key={m.method} className={`flex cursor-pointer gap-4 rounded-2xl border p-5 transition ${payment === m.method ? "border-cocoa-600 bg-white" : "border-cream-400 hover:border-cocoa-400"}`}>
                    <input type="radio" name="paymentMethod" value={m.method} checked={payment === m.method} onChange={() => setPayment(m.method)} className="mt-1 accent-cocoa-600" />
                    <span>
                      <span className="block font-medium">{m.label}</span>
                      <span className="mt-1 block text-sm text-cocoa-500">{m.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
            {errors.paymentMethod && <p className="field-error">{errors.paymentMethod}</p>}
          </fieldset>
        </div>

        <aside className="lg:col-span-5">
          <div className="card sticky top-28 p-6">
            <h2 className="text-2xl">Vaša porudžbina</h2>
            <ul className="mt-5 divide-y divide-cream-300">
              {lines.map((l) => {
                const sl = data?.lines.find((x) => x.variantId === l.variantId);
                return (
                  <li key={l.variantId} className="flex items-center gap-4 py-3">
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg">
                      <MediaOrPlaceholder src={l.imageUrl} alt={l.name} motif={motifForCategory(l.categorySlug)} />
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-cocoa-600 text-[10px] text-ivory">{l.quantity}</span>
                    </div>
                    <div className="flex-1 text-sm">
                      <p className="font-medium">{l.name}</p>
                      {l.variantName && <p className="text-cocoa-400">{l.variantName}</p>}
                      {sl?.problem && <p className="text-rose-700">{sl.problem}</p>}
                    </div>
                    <p className="text-sm">{formatPrice((sl?.unitPrice ?? l.unitPrice) * l.quantity)}</p>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex gap-2">
              <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Kod za popust" className="field py-2.5" aria-label="Kod za popust" />
              <button type="button" className="btn-outline btn-sm shrink-0" onClick={() => setCoupon(couponInput.trim() || undefined)}>
                Primeni
              </button>
            </div>
            {coupon && data?.couponError && <p className="field-error">{data.couponError}</p>}
            {coupon && data?.couponCode && <p className="mt-1 text-[13px] text-emerald-800">Kupon {data.couponCode} je primenjen.</p>}

            <dl className="mt-5 space-y-2.5 border-t border-cream-300 pt-4 text-[15px]">
              <div className="flex justify-between"><dt>Međuzbir</dt><dd>{data ? formatPrice(data.subtotal) : "…"}</dd></div>
              {!!data?.discount && <div className="flex justify-between text-emerald-800"><dt>Popust</dt><dd>−{formatPrice(data.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Dostava</dt><dd>{data ? (data.shippingFee === 0 ? "Besplatna" : formatPrice(data.shippingFee)) : "…"}</dd></div>
              <div className="flex justify-between border-t border-cream-300 pt-3 text-xl"><dt>Ukupno</dt><dd className="font-medium">{data ? formatPrice(data.total) : "…"}</dd></div>
              {!!data?.vatAmount && <p className="text-right text-xs text-cocoa-400">Uključen PDV: {formatPrice(data.vatAmount)}</p>}
            </dl>

            <label className="mt-5 flex items-start gap-3 text-sm text-cocoa-500">
              <input type="checkbox" name="acceptTerms" className="mt-0.5 accent-cocoa-600" required />
              <span>
                Prihvatam <Link href="/uslovi-koriscenja" target="_blank" className="link-underline">uslove kupovine</Link> i <Link href="/politika-privatnosti" target="_blank" className="link-underline">politiku privatnosti</Link>.
              </span>
            </label>
            {errors.acceptTerms && <p className="field-error">{errors.acceptTerms}</p>}

            <button type="submit" className="btn-primary mt-6 h-14 w-full text-[13px]" disabled={submitting || loading || !storeOpen || !methods.length || data?.hasProblems}>
              {submitting ? "Šaljem porudžbinu…" : `Poruči${data ? ` — ${formatPrice(data.total)}` : ""}`}
            </button>
            <p className="mt-3 text-center text-xs text-cocoa-400">Klikom na „Poruči“ porudžbina je obavezujuća. Potvrdu dobijate na ekranu{" "}i emailom.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function F({ name, label, type = "text", auto, optional, half, placeholder, inputMode, errors }: { errors: Record<string, string>; name: string; label: string; type?: string; auto?: string; optional?: boolean; half?: boolean; placeholder?: string; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"] }) {
  return (
    <div className={half ? "" : "sm:col-span-2"}>
      <label htmlFor={name} className="field-label">
        {label} {optional && <span className="font-normal text-cocoa-400">(opciono)</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={auto}
        required={!optional}
        placeholder={placeholder}
        inputMode={inputMode}
        className={`field ${errors[name] ? "border-rose-400" : ""}`}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `${name}-err` : undefined}
      />
      {errors[name] && <p id={`${name}-err`} className="field-error">{errors[name]}</p>}
    </div>
  );
}
