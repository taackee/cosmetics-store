"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type FormState } from "@/app/(store)/actions";

export function NewsletterForm({ variant = "light", source = "homepage" }: { variant?: "light" | "footer"; source?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeNewsletter, null);
  if (state?.ok) {
    return <p className="font-serif text-xl text-cocoa-600">Hvala! Dobrodošli u naš krug. ✨</p>;
  }
  return (
    <form action={action} className={variant === "footer" ? "flex flex-col gap-2" : "mx-auto flex w-full max-w-xl flex-col gap-3 sm:flex-row"} noValidate>
      <input type="hidden" name="source" value={source} />
      {variant !== "footer" && (
        <input name="firstName" placeholder="Ime (opciono)" className="field sm:max-w-[38%]" autoComplete="given-name" aria-label="Ime" />
      )}
      <input name="email" type="email" required placeholder="Vaša email adresa" className="field flex-1" autoComplete="email" aria-label="Email adresa" />
      <button className={variant === "footer" ? "btn-outline btn-sm py-3" : "btn-primary"} disabled={pending}>
        {pending ? "Šaljem…" : "Prijavi se"}
      </button>
      {state?.error && <p className="field-error w-full sm:basis-full" role="alert">{state.error}</p>}
    </form>
  );
}
