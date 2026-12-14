/**
 * Default values for every editable setting. Everything here can be changed
 * from the admin panel (Sadržaj sajta / Podešavanja) and is stored in the
 * `Setting` table. Defaults are merged with stored values at read time, so new
 * settings can be added without migrations.
 *
 * NOTE: Factual business data (company info, VAT, bank account, legal text)
 * is intentionally left blank / marked as "[POPUNITI]" — it must be completed
 * with accurate information before launch.
 */
export const defaultSettings = {
  brand: {
    name: "A.A. Routine",
    tagline: "Minimalistička nega tela",
    logoUrl: "",
  },
  announcement: {
    enabled: true,
    messages:
      "Otkrijte svoj novi omiljeni ritual nege.\nBesplatna dostava za porudžbine iznad {{besplatnaDostava}}.\nMali luksuz, dostavljen na vaša vrata.",
  },
  hero: {
    eyebrow: "Clean Musk & Soft Vanilla",
    headline: "Čista nega. Ništa suvišno.",
    description:
      "Piling, losion i mist u dva mirisa — svež beli mošus i mekana vanila. Minimalistička ambalaža, nenametljiv miris i rutina koja traje tri koraka.",
    primaryCta: "Kupi sada",
    secondaryCta: "Otkrij kolekciju",
    imageUrl: "/products/aa-kolekcija-clean-musk.svg",
  },
  home: {
    featuredEyebrow: "Kolekcija",
    featuredTitle: "Tri koraka. Dva mirisa.",
    featuredText: "A.A. piling, losion i mist — izaberite Clean Musk ili Soft Vanilla i složite svoju rutinu.",
    experienceEyebrow: "Naša filozofija",
    experienceTitle: "Više od nege. Osećaj.",
    experienceText:
      "Postoje trenuci koji pripadaju samo vama. Topla voda, miris koji vas obavije, dlanovi koji polako klize preko kože. Verujemo da nega tela nije obaveza, već mali svakodnevni ritual — trenutak da usporite, udahnete i osetite se lepo u svojoj koži.\n\nZato stvaramo proizvode koje ćete želeti da koristite: teksture koje se tope na koži i mirise koji ostaju sa vama dugo nakon što izađete iz kupatila.",
    experienceCta: "Upoznajte nas",
    experienceImageUrl: "/products/aa-kolekcija-soft-vanilla.svg",
    benefitsEyebrow: "Zašto baš mi",
    benefitsTitle: "Zašto ćete nas zavoleti",
    benefit1Title: "Svež, čist miris",
    benefit1Text: "Mirisi građeni oko belog mošusa i vanile — nežni i nenametljivi, nikad napadni.",
    benefit2Title: "Praktična ambalaža",
    benefit2Text: "Losion u boci sa pumpicom — jedna ruka, jedan pritisak, bez prosipanja.",
    benefit3Title: "Pažljivo birani sastojci",
    benefit3Text: "Svaki proizvod nastaje sa pažnjom prema onome što nanosite na kožu.",
    benefit4Title: "Mali svakodnevni luksuz",
    benefit4Text: "Osećaj spa tretmana — u vašem kupatilu, svakog dana.",
    discoveryEyebrow: "Otkrijte",
    discoveryTitle: "Pronađite svoj ritual",
    discoveryText: "Kombinujte piling, losion i mist istog mirisa — slojevi istog mirisa prirodno se nadovezuju jedan na drugi.",
    discoveryCta: "Pogledaj sve proizvode",
    promoEnabled: true,
    promoTitle: "Vaš ritual, upotpunjen",
    promoText: "Kombinujte proizvode iz kolekcije i uživajte u besplatnoj dostavi iznad {{besplatnaDostava}}.",
    promoCta: "Kreiraj svoj set",
    promoLink: "/shop",
    promoImageUrl: "/products/aa-losion-soft-vanilla.svg",
    newsletterTitle: "Pridružite se našem krugu",
    newsletterText: "Budite prvi koji saznaju za nove mirise, posebne ponude i male tajne lepe nege.",
    socialTitle: "Pratite naš ritual",
    socialText: "Inspiracija, novi mirisi i trenuci nege — na našem Instagramu.",
  },
  about: {
    eyebrow: "O nama",
    title: "Nastali iz ljubavi prema malim ritualima",
    imageUrl: "",
  },
  contact: {
    email: "kontakt@[domen].rs",
    phone: "+381 6X XXX XXXX",
    address: "[POPUNITI: adresa]",
    hours: "Ponedeljak – petak, 09–17h",
    companyName: "[POPUNITI: pun naziv firme]",
    pib: "",
    mb: "",
  },
  social: {
    instagram: "https://instagram.com/",
    facebook: "",
    tiktok: "",
  },
  footer: {
    about: "Proizvodi za negu tela stvoreni da svakodnevicu pretvore u mali ritual lepote.",
    paymentInfo: "Plaćanje pouzećem ili uplatom na račun.",
    copyright: "Sva prava zadržana.",
  },
  shipping: {
    fee: 390,
    freeThreshold: 5000,
    deliveryTime: "2–4 radna dana",
    info: "Porudžbine šaljemo kurirskom službom na teritoriji Srbije. [POPUNITI: naziv kurirske službe i uslove dostave]",
  },
  payments: {
    codEnabled: true,
    codDescription: "Platite gotovinom kuriru prilikom preuzimanja paketa.",
    bankEnabled: true,
    bankDescription: "Uplatite iznos na naš račun. Porudžbinu šaljemo nakon evidentirane uplate.",
    bankAccountHolder: "[POPUNITI]",
    bankAccountNumber: "",
    bankName: "",
    cardEnabled: false,
    cardDescription: "Sigurno plaćanje platnom karticom.",
  },
  tax: {
    vatEnabled: false,
    vatRate: 20,
    note: "Proverite sa knjigovođom da li ste u sistemu PDV-a pre uključivanja ove opcije.",
  },
  notifications: {
    adminEmails: "",
    notifyAdminOnNewOrder: true,
    sendCustomerEmails: true,
  },
  store: {
    open: true,
    closedMessage: "Prodavnica je trenutno zatvorena za nove porudžbine. Uskoro se vraćamo!",
    currency: "RSD",
  },
  seo: {
    title: "[BRAND NAME] — Minimalistička nega tela",
    description: "Pilinzi, losioni i mistovi za telo. Mali svakodnevni luksuz, dostavljen na vaša vrata.",
    ogImageUrl: "",
  },
  emailTemplates: {
    orderConfirmationSubject: "Hvala na porudžbini #{{brojPorudzbine}}",
    orderConfirmationBody:
      "Draga/i {{ime}},\n\nhvala vam što ste izabrali {{brend}}! Primili smo vašu porudžbinu #{{brojPorudzbine}}.\n\n{{stavke}}\n\nUkupno: {{ukupno}}\nNačin plaćanja: {{nacinPlacanja}}\n\n{{uputstvoZaPlacanje}}\n\nJavićemo vam se čim porudžbina bude poslata.\n\nS ljubavlju,\n{{brend}}",
    orderProcessingSubject: "Vaša porudžbina #{{brojPorudzbine}} je u pripremi",
    orderProcessingBody:
      "Draga/i {{ime}},\n\nvaša porudžbina #{{brojPorudzbine}} je potvrđena i upravo je pripremamo sa puno pažnje.\n\n{{brend}}",
    orderShippedSubject: "Vaša porudžbina #{{brojPorudzbine}} je na putu",
    orderShippedBody:
      "Draga/i {{ime}},\n\nvaša porudžbina #{{brojPorudzbine}} je poslata i uskoro stiže na adresu:\n{{adresa}}\n\nUživajte u svom novom ritualu!\n\n{{brend}}",
    orderCancelledSubject: "Porudžbina #{{brojPorudzbine}} je otkazana",
    orderCancelledBody:
      "Draga/i {{ime}},\n\nvaša porudžbina #{{brojPorudzbine}} je otkazana. Ako imate pitanja, slobodno nam se javite na {{kontaktEmail}}.\n\n{{brend}}",
  },
};

export type Settings = typeof defaultSettings;
export type SettingsGroup = keyof Settings;
