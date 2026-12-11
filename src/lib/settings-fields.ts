import type { SettingsGroup } from "./settings-defaults";

/**
 * Describes how each editable setting is shown in the admin panel.
 * Used both to render forms and to validate/coerce submitted values.
 */
export type FieldType = "text" | "textarea" | "number" | "checkbox" | "image" | "email" | "url";
export type FieldDef = { key: string; label: string; type: FieldType; help?: string; rows?: number };
export type FieldGroup = { group: SettingsGroup; title: string; description?: string; fields: FieldDef[] };

const t = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "text", help });
const ta = (key: string, label: string, rows = 3, help?: string): FieldDef => ({ key, label, type: "textarea", rows, help });
const img = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "image", help });
const cb = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "checkbox", help });
const num = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "number", help });

const PH = "Možete koristiti {{brend}} i {{besplatnaDostava}}.";

export const CONTENT_SECTIONS: Record<string, { label: string; groups: FieldGroup[] }> = {
  brend: {
    label: "Brend",
    groups: [
      {
        group: "brand",
        title: "Identitet brenda",
        description: "Naziv brenda se automatski prikazuje u celom sajtu, emailovima i administraciji.",
        fields: [t("name", "Naziv brenda"), t("tagline", "Slogan"), img("logoUrl", "Logo", "PNG ili SVG sa providnom pozadinom. Ako nema loga, prikazuje se naziv brenda.")],
      },
    ],
  },
  najava: {
    label: "Traka sa najavom",
    groups: [{ group: "announcement", title: "Traka na vrhu sajta", fields: [cb("enabled", "Prikaži traku"), ta("messages", "Poruke (jedna po redu — smenjuju se)", 4, PH)] }],
  },
  hero: {
    label: "Hero sekcija",
    groups: [
      {
        group: "hero",
        title: "Glavna sekcija početne strane",
        fields: [t("eyebrow", "Mali natpis iznad naslova"), ta("headline", "Glavni naslov", 2), ta("description", "Opis", 3), t("primaryCta", "Tekst glavnog dugmeta"), t("secondaryCta", "Tekst drugog dugmeta"), img("imageUrl", "Hero fotografija", "Preporučeno 1600×2000 px (format 4:5).")],
      },
    ],
  },
  pocetna: {
    label: "Početna strana",
    groups: [
      { group: "home", title: "Istaknuti proizvodi", description: "Proizvode označavate kao istaknute u sekciji Proizvodi.", fields: [t("featuredEyebrow", "Mali natpis"), t("featuredTitle", "Naslov"), ta("featuredText", "Tekst", 2)] },
      { group: "home", title: "Sekcija o doživljaju brenda", fields: [t("experienceEyebrow", "Mali natpis"), t("experienceTitle", "Naslov"), ta("experienceText", "Tekst", 6, "Prazan red = novi pasus."), t("experienceCta", "Tekst linka"), img("experienceImageUrl", "Fotografija")] },
      {
        group: "home",
        title: "Zašto ćete nas zavoleti (do 4 kartice)",
        description: "Ne navodite tvrdnje koje nisu proverene. Prazan naslov sakriva karticu.",
        fields: [t("benefitsEyebrow", "Mali natpis"), t("benefitsTitle", "Naslov sekcije"), t("benefit1Title", "Kartica 1 — naslov"), ta("benefit1Text", "Kartica 1 — tekst", 2), t("benefit2Title", "Kartica 2 — naslov"), ta("benefit2Text", "Kartica 2 — tekst", 2), t("benefit3Title", "Kartica 3 — naslov"), ta("benefit3Text", "Kartica 3 — tekst", 2), t("benefit4Title", "Kartica 4 — naslov"), ta("benefit4Text", "Kartica 4 — tekst", 2)],
      },
      { group: "home", title: "Otkrijte kolekciju", fields: [t("discoveryEyebrow", "Mali natpis"), t("discoveryTitle", "Naslov"), ta("discoveryText", "Tekst", 2), t("discoveryCta", "Tekst dugmeta")] },
      { group: "home", title: "Promotivni baner", fields: [cb("promoEnabled", "Prikaži baner"), t("promoTitle", "Naslov"), ta("promoText", "Tekst", 2, PH), t("promoCta", "Tekst dugmeta"), t("promoLink", "Link dugmeta", "npr. /shop ili /kategorija/losioni-za-telo"), img("promoImageUrl", "Fotografija")] },
      { group: "home", title: "Newsletter i Instagram", fields: [t("newsletterTitle", "Newsletter naslov"), ta("newsletterText", "Newsletter tekst", 2), t("socialTitle", "Instagram naslov"), ta("socialText", "Instagram tekst", 2)] },
    ],
  },
  "o-nama": {
    label: "O nama",
    groups: [{ group: "about", title: "Zaglavlje stranice O nama", description: "Tekst stranice menjate na kartici „Stranice“.", fields: [t("eyebrow", "Mali natpis"), t("title", "Naslov"), img("imageUrl", "Fotografija")] }],
  },
  kontakt: {
    label: "Kontakt i futer",
    groups: [
      { group: "contact", title: "Kontakt podaci", fields: [{ key: "email", label: "Email", type: "email" }, t("phone", "Telefon"), t("hours", "Radno vreme"), ta("address", "Adresa", 2)] },
      { group: "contact", title: "Podaci o firmi", description: "Obavezno popunite pre pokretanja prodaje (zakon o e-trgovini).", fields: [t("companyName", "Pun naziv firme / preduzetnika"), t("pib", "PIB"), t("mb", "Matični broj")] },
      { group: "social", title: "Društvene mreže", fields: [{ key: "instagram", label: "Instagram URL", type: "url" }, { key: "facebook", label: "Facebook URL", type: "url" }, { key: "tiktok", label: "TikTok URL", type: "url" }] },
      { group: "footer", title: "Futer", fields: [ta("about", "Kratak tekst o brendu", 2), t("paymentInfo", "Informacija o plaćanju"), t("copyright", "Tekst autorskih prava")] },
    ],
  },
  seo: {
    label: "SEO",
    groups: [{ group: "seo", title: "Podrazumevani SEO podaci", fields: [t("title", "Naslov sajta (title)"), ta("description", "Opis sajta (meta description)", 2), img("ogImageUrl", "Slika za deljenje na mrežama", "1200×630 px")] }],
  },
  email: {
    label: "Email šabloni",
    groups: [
      {
        group: "emailTemplates",
        title: "Email poruke kupcima",
        description: "Dostupne promenljive: {{ime}}, {{prezime}}, {{brojPorudzbine}}, {{stavke}}, {{ukupno}}, {{nacinPlacanja}}, {{uputstvoZaPlacanje}}, {{adresa}}, {{brend}}, {{kontaktEmail}}.",
        fields: [
          t("orderConfirmationSubject", "Potvrda porudžbine — naslov"),
          ta("orderConfirmationBody", "Potvrda porudžbine — tekst", 10),
          t("orderProcessingSubject", "U pripremi — naslov"),
          ta("orderProcessingBody", "U pripremi — tekst", 6),
          t("orderShippedSubject", "Poslata — naslov"),
          ta("orderShippedBody", "Poslata — tekst", 6),
          t("orderCancelledSubject", "Otkazana — naslov"),
          ta("orderCancelledBody", "Otkazana — tekst", 6),
        ],
      },
    ],
  },
};

export const SETTINGS_SECTIONS: Record<string, { label: string; groups: FieldGroup[] }> = {
  prodavnica: {
    label: "Prodavnica",
    groups: [{ group: "store", title: "Dostupnost prodavnice", fields: [cb("open", "Prodavnica prima porudžbine"), ta("closedMessage", "Poruka kada je prodavnica zatvorena", 2)] }],
  },
  dostava: {
    label: "Dostava",
    groups: [
      {
        group: "shipping",
        title: "Cena i uslovi dostave",
        fields: [num("fee", "Cena dostave (RSD)"), num("freeThreshold", "Besplatna dostava iznad (RSD)", "0 = nema besplatne dostave"), t("deliveryTime", "Rok isporuke (prikaz)"), ta("info", "Informacije o dostavi (na stranici proizvoda)", 3)],
      },
    ],
  },
  placanje: {
    label: "Plaćanje",
    groups: [
      { group: "payments", title: "Plaćanje pouzećem", fields: [cb("codEnabled", "Omogućeno"), ta("codDescription", "Opis na stranici za plaćanje", 2)] },
      {
        group: "payments",
        title: "Uplata na račun",
        fields: [cb("bankEnabled", "Omogućeno"), ta("bankDescription", "Opis na stranici za plaćanje", 2), t("bankAccountHolder", "Primalac"), t("bankName", "Banka"), t("bankAccountNumber", "Broj tekućeg računa")],
      },
      {
        group: "payments",
        title: "Platne kartice (online)",
        description: "Kartično plaćanje se prikazuje kupcima SAMO kada je uključeno ovde I kada je platni provajder tehnički povezan (vidi Integracije).",
        fields: [cb("cardEnabled", "Omogućeno"), ta("cardDescription", "Opis na stranici za plaćanje", 2)],
      },
    ],
  },
  porez: {
    label: "PDV",
    groups: [
      {
        group: "tax",
        title: "PDV",
        description: "Cene u prodavnici su uvek konačne (sa PDV-om ako ste obveznik). Uključivanjem se na porudžbini prikazuje iznos PDV-a sadržan u ceni.",
        fields: [cb("vatEnabled", "Firma je u sistemu PDV-a"), num("vatRate", "Stopa PDV-a (%)"), ta("note", "Interna napomena", 2)],
      },
    ],
  },
  obavestenja: {
    label: "Obaveštenja",
    groups: [
      {
        group: "notifications",
        title: "Email obaveštenja",
        fields: [cb("notifyAdminOnNewOrder", "Pošalji mi email za svaku novu porudžbinu"), ta("adminEmails", "Email adrese za obaveštenja (odvojene zarezom)", 2), cb("sendCustomerEmails", "Šalji kupcima email potvrde i promene statusa")],
      },
    ],
  },
};
