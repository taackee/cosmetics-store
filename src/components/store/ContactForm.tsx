"use client";

import { useActionState } from "react";
import { submitContact, type FormState } from "@/app/(store)/actions";

export function ContactForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(submitContact, null);
  if (state?.ok) {
    return (
      <div className="py-10 text-center">
        <p className="font-serif text-3xl">Hvala na poruci!</p>
        <p className="mt-3 text-cocoa-500">Javićemo vam se uskoro.</p>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="c-name" className="field-label">Ime i prezime</label>
        <input id="c-name" name="name" required className="field" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="c-phone" className="field-label">Telefon <span className="font-normal text-cocoa-400">(opciono)</span></label>
        <input id="c-phone" name="phone" type="tel" className="field" autoComplete="tel" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-email" className="field-label">Email</label>
        <input id="c-email" name="email" type="email" required className="field" autoComplete="email" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-msg" className="field-label">Poruka</label>
        <textarea id="c-msg" name="message" required rows={5} className="field" />
      </div>
      {state?.error && <p className="field-error sm:col-span-2" role="alert">{state.error}</p>}
      <button className="btn-primary sm:col-span-2" disabled={pending}>{pending ? "Šaljem…" : "Pošalji poruku"}</button>
    </form>
  );
}
