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
    name: "[BRAND NAME]",
    tagline: "Rituali nege tela",
    logoUrl: "",
  },
  announcement: {
    enabled: true,
    messages:
      "Otkrijte svoj novi omiljeni ritual nege.\nBesplatna dostava za porudžbine iznad {{besplatnaDostava}}.\nMali luksuz, dostavljen na vaša vrata.",
  },
  hero: {
    eyebrow: "Nova kolekcija za negu tela",
    headline: "Vaša koža zaslužuje malo magije.",
    description:
      "Otkrijte kolekciju predivnih proizvoda za negu tela, stvorenih da svakodnevnu rutinu pretvore u trenutke kojima se radujete.",
    primaryCta: "Kupi sada",
    secondaryCta: "Otkrij kolekciju",
    imageUrl: "",
  },
  home: {
    featuredEyebrow: "Kolekcija",
    featuredTitle: "Tri koraka do kože koja miriše na nežnost",
    featuredText: "Piling, losion i mist — mali ritual koji počinje pod tušem i traje ceo dan.",
    experienceEyebrow: "Naša filozofija",
    experienceTitle: "Više od nege. Osećaj.",
    experienceText:
      "Postoje trenuci koji pripadaju samo vama. Topla voda, miris koji vas obavije, dlanovi koji polako klize preko kože. Verujemo da nega tela nije obaveza, već mali svakodnevni ritual — trenutak da usporite, udahnete i osetite se lepo u svojoj koži.\n\nZato stvaramo proizvode koje ćete želeti da koristite: teksture koje se tope na koži i mirise koji ostaju sa vama dugo nakon što izađete iz kupatila.",
    experienceCta: "Upoznajte nas",
    experienceImageUrl: "",
    benefitsEyebrow: "Zašto baš mi",
    benefitsTitle: "Zašto ćete nas zavoleti",
    benefit1Title: "Mirisi koji se pamte",
    benefit1Text: "Pažljivo birane mirisne kompozicije koje pretvaraju svaku negu u malo putovanje.",
    benefit2Title: "Trenutak samo za vas",
    benefit2Text: "Svakodnevni ritual koji vas podseća da usporite i posvetite se sebi.",
    benefit3Title: "Pažljivo birani sastojci",
    benefit3Text: "Svaki proizvod nastaje sa pažnjom prema onome što nanosite na kožu.",
    benefit4Title: "Mali svakodnevni luksuz",
    benefit4Text: "Osećaj spa tretmana — u vašem kupatilu, svakog dana.",
    discoveryEyebrow: "Otkrijte",
    discoveryTitle: "Pronađite svoj ritual",
    discoveryText: "Kombinujte piling, losion i mist istog mirisa i pustite da vas prati od jutra do večeri.",
    discoveryCta: "Pogledaj sve proizvode",
    promoEnabled: true,
    promoTitle: "Vaš ritual, upotpunjen",
    promoText: "Kombinujte proizvode iz kolekcije i uživajte u besplatnoj dostavi iznad {{besplatnaDostava}}.",
    promoCta: "Kreiraj svoj set",
    promoLink: "/shop",
    promoImageUrl: "",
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
    title: "[BRAND NAME] — Rituali nege tela",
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
