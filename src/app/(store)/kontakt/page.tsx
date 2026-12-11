import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/store/ContactForm";

export const metadata: Metadata = { title: "Kontakt", description: "Pišite nam — rado ćemo odgovoriti na sva vaša pitanja." };

export default async function ContactPage() {
  const s = await getSettings();
  const c = s.contact;
  return (
    <div className="container-x py-14 md:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Kontakt</p>
        <h1 className="mt-3 text-5xl md:text-6xl">Tu smo za vas</h1>
        <p className="mt-4 text-cocoa-500">Imate pitanje o proizvodu, porudžbini ili saradnji? Pišite nam — odgovaramo u najkraćem roku.</p>
      </div>
      <div className="mx-auto mt-14 grid max-w-5xl gap-10 md:grid-cols-5">
        <div className="space-y-6 md:col-span-2">
          {c.email && <Info label="Email"><a href={`mailto:${c.email}`} className="link-underline">{c.email}</a></Info>}
          {c.phone && <Info label="Telefon"><a href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a></Info>}
          {c.hours && <Info label="Radno vreme">{c.hours}</Info>}
          {c.address && <Info label="Adresa">{c.address}</Info>}
          {(c.companyName || c.pib || c.mb) && (
            <Info label="Podaci o firmi">
              <span className="block">{c.companyName}</span>
              {c.pib && <span className="block text-sm text-cocoa-400">PIB: {c.pib}</span>}
              {c.mb && <span className="block text-sm text-cocoa-400">MB: {c.mb}</span>}
            </Info>
          )}
        </div>
        <div className="card p-6 md:col-span-3 md:p-8">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-1.5">{label}</p>
      <div className="text-[17px]">{children}</div>
    </div>
  );
}
