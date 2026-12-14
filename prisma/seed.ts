/**
 * Seeds the database with:
 *  - the first OWNER admin account (from ADMIN_EMAIL / ADMIN_PASSWORD)
 *  - the three initial categories
 *  - the six A.A. products (piling, losion, mist × Clean Musk / Soft Vanilla) with packaging images
 *  - editable static pages and FAQ with [POPUNITI] markers for facts that must be verified
 *
 * Safe to run multiple times (idempotent). Never overwrites content you already edited.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  // ── Admin ──
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
    const exists = await db.adminUser.findUnique({ where: { email } });
    if (!exists) {
      await db.adminUser.create({ data: { email, name: "Vlasnik", role: "OWNER", passwordHash: await bcrypt.hash(password, 12) } });
      console.log(`✔ Admin created: ${email}`);
    } else console.log(`• Admin ${email} already exists — password unchanged.`);
  } else {
    console.warn("! ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin account created.");
  }

  // ── Categories ──
  const cats = [
    { slug: "pilinzi-za-telo", name: "Pilinzi za telo", description: "Nežno uklanjanje umornih ćelija i koža koja je spremna da upije negu.", position: 1 },
    { slug: "losioni-za-telo", name: "Losioni za telo", description: "Lagane teksture koje se tope na koži i ostavljaju je mekom i mirisnom.", position: 2 },
    { slug: "mistovi-za-telo", name: "Mistovi za telo", description: "Lagan oblak mirisa — poslednji dodir vašeg rituala.", position: 3 },
  ];
  const catIds: Record<string, string> = {};
  for (const c of cats) {
    const row = await db.category.upsert({ where: { slug: c.slug }, create: c, update: {} });
    catIds[c.slug] = row.id;
  }

  // ── A.A. products ──
  // Positioning, scents, packaging and prices follow the market research (21 respondents):
  // clean/powdery musk and soft vanilla scents, minimalist beige/white packaging, pump bottle for
  // lotion, lotion ≈ 799–999 RSD, mist 1.200–1.499 RSD. Ingredients (INCI) are intentionally left
  // empty: they must come from the manufacturer before launch.
  const SCENT = {
    musk: { name: "Clean Musk", notes: "Beli mošus · svež pamuk · čisto, tek oprano rublje", desc: "Clean Musk je čist, pudrast miris belog mošusa i svežeg pamuka — prisutan, ali nikad napadan." },
    vanilla: { name: "Soft Vanilla", notes: "Vanila · kokosovo mleko · topli mošus", desc: "Soft Vanilla je topao, mekan miris vanile i kokosovog mleka — sladak taman koliko treba, bez prenaglašene slatkoće." },
  };
  const USE = {
    scrub: "Pod tušem nanesite na vlažnu kožu i nežno masirajte kružnim pokretima, zatim isperite toplom vodom. Koristite jednom do dva puta nedeljno. Ne nanosite na oštećenu ili nadraženu kožu.",
    lotion: "Jedan do dva pritiska pumpice nanesite na čistu kožu i umasirajte. Najbolje posle tuširanja i pilinga.",
    mist: "Raspršite sa udaljenosti od 15–20 cm na kožu. Za izraženiji miris nanesite preko A.A. losiona istog mirisa. Izbegavajte kontakt sa očima.",
  };
  type Line = "scrub" | "lotion" | "mist";
  const TYPE: Record<Line, { cat: string; title: string; file: string; volume: string }> = {
    scrub: { cat: "pilinzi-za-telo", title: "Piling za telo", file: "piling", volume: "250 g" },
    lotion: { cat: "losioni-za-telo", title: "Losion za telo", file: "losion", volume: "250 ml" },
    mist: { cat: "mistovi-za-telo", title: "Mist za telo", file: "mist", volume: "100 ml" },
  };
  const products: { line: Line; scent: keyof typeof SCENT; sku: string; price: number; salePrice?: number; featured: boolean; stock: number; short: string; intro: string; body: string }[] = [
    {
      line: "scrub", scent: "musk", sku: "SCRUB-001", price: 1290, featured: true, stock: 25,
      short: "Piling za glatku kožu sa svežim, čistim mirisom belog mošusa — prvi korak A.A. rutine.",
      intro: "A.A. piling je prvi korak rutine: pod tušem, pre losiona i mista.",
      body: "Teglica širokog otvora lako se koristi i mokrim rukama. Posle pilinga koža je spremna za losion istog mirisa.",
    },
    {
      line: "scrub", scent: "vanilla", sku: "SCRUB-002", price: 1290, salePrice: 1090, featured: false, stock: 4,
      short: "Piling sa mekim mirisom vanile i kokosa — prvi korak A.A. rutine.",
      intro: "A.A. piling je prvi korak rutine: pod tušem, pre losiona i mista.",
      body: "Teglica širokog otvora lako se koristi i mokrim rukama. Posle pilinga koža je spremna za losion istog mirisa.",
    },
    {
      line: "lotion", scent: "musk", sku: "LOTION-001", price: 899, featured: true, stock: 30,
      short: "Lagan losion u boci sa pumpicom, sa čistim mirisom belog mošusa i svežeg pamuka.",
      intro: "A.A. losion je drugi korak rutine — posle tuširanja i pilinga.",
      body: "Zamišljen je kao lagana tekstura koja se lako razmazuje, bez osećaja težine na koži. Boca sa pumpicom omogućava doziranje jednom rukom — bez odvrtanja i prosipanja.",
    },
    {
      line: "lotion", scent: "vanilla", sku: "LOTION-002", price: 899, featured: false, stock: 20,
      short: "Lagan losion u boci sa pumpicom, sa toplim, mekim mirisom vanile i kokosa.",
      intro: "A.A. losion je drugi korak rutine — posle tuširanja i pilinga.",
      body: "Zamišljen je kao lagana tekstura koja se lako razmazuje, bez osećaja težine na koži. Boca sa pumpicom omogućava doziranje jednom rukom — bez odvrtanja i prosipanja.",
    },
    {
      line: "mist", scent: "musk", sku: "MIST-001", price: 1390, featured: true, stock: 40,
      short: "Mist za telo sa mirisom belog mošusa i tek opranog rublja — svež, čist i nenametljiv.",
      intro: "A.A. mist je poslednji korak rutine i mali podsetnik tokom dana.",
      body: "Fini raspršivač nanosi lagan oblak mirisa. Miris se najbolje nadovezuje kada ga nanesete preko A.A. losiona istog mirisa — sloj na sloj.",
    },
    {
      line: "mist", scent: "vanilla", sku: "MIST-002", price: 1390, featured: false, stock: 18,
      short: "Mist za telo sa mirisom vanile i kokosovog mleka — topao i mekan, bez prenaglašene slatkoće.",
      intro: "A.A. mist je poslednji korak rutine i mali podsetnik tokom dana.",
      body: "Fini raspršivač nanosi lagan oblak mirisa. Miris se najbolje nadovezuje kada ga nanesete preko A.A. losiona istog mirisa — sloj na sloj.",
    },
  ];
  const scentFile = { musk: "clean-musk", vanilla: "soft-vanilla" } as const;
  let pos = 0;
  for (const p of products) {
    pos++;
    const t = TYPE[p.line];
    const sc = SCENT[p.scent];
    const slug = `aa-${t.file}-${scentFile[p.scent]}`;
    if (await db.product.findUnique({ where: { slug } })) continue;
    const name = `A.A. ${t.title} — ${sc.name}`;
    const images = [
      { url: `/products/${slug}.svg`, alt: `${name} — ambalaža` },
      { url: `/products/aa-kolekcija-${scentFile[p.scent]}.svg`, alt: `A.A. rutina ${sc.name} — piling, losion i mist` },
    ];
    const media = [];
    for (const img of images) {
      media.push(await db.media.create({ data: { filename: img.url.split("/").pop()!, mimeType: "image/svg+xml", size: 0, externalUrl: img.url, alt: img.alt } }));
    }
    await db.product.create({
      data: {
        slug,
        sku: p.sku,
        name,
        categoryId: catIds[t.cat],
        shortDescription: p.short,
        description: `${p.intro}\n\n${p.body}\n\n${sc.desc}\n\nKombinujte piling, losion i mist ${sc.name} za kompletnu A.A. rutinu.`,
        price: p.price,
        salePrice: p.salePrice ?? null,
        ...(p.line === "scrub" ? { weight: t.volume } : { volume: t.volume }),
        ingredients: null,
        fragranceNotes: sc.notes,
        usage: USE[p.line],
        status: "ACTIVE",
        featured: p.featured,
        isSampleData: false,
        seoTitle: name,
        seoDescription: p.short,
        position: pos,
        images: { create: media.map((m, i) => ({ mediaId: m.id, alt: images[i].alt, position: i })) },
        variants: {
          create: [
            {
              name: t.volume,
              sku: `${p.sku}-${t.volume.replace(/\s/g, "").toUpperCase()}`,
              stock: p.stock,
              position: 0,
              stockMovements: { create: { change: p.stock, stockAfter: p.stock, reason: "INITIAL", note: "Početno stanje" } },
            },
          ],
        },
      },
    });
  }

  // ── Static pages ──
  const pages = [
    {
      slug: "o-nama",
      title: "O nama",
      content:
        "[POPUNITI: priča o brendu — kako je nastao, ko stoji iza njega i šta vas pokreće.]\n\nVerujemo da nega tela može biti mnogo više od navike. Može biti trenutak samo za vas — miris koji vas smiri posle dugog dana, tekstura koja vas podseti da usporite, mali luksuz koji priuštite sebi bez razloga.\n\n## Naša obećanja\n\n- Proizvodi koje i same rado koristimo\n- Mirisi birani sa pažnjom\n- Iskrena komunikacija o svakom proizvodu\n\n[POPUNITI: proverene informacije o proizvodnji, sastojcima i poreklu proizvoda.]",
    },
    {
      slug: "dostava-i-povrat",
      title: "Dostava i povrat",
      content:
        "## Dostava\n\nPorudžbine šaljemo na teritoriji Republike Srbije. [POPUNITI: naziv kurirske službe]\n\n- Rok isporuke: [POPUNITI] radna dana od potvrde porudžbine\n- Cena dostave i prag za besplatnu dostavu prikazani su u korpi i podešavaju se u admin panelu\n\n## Plaćanje\n\nMožete platiti pouzećem (gotovinom kuriru) ili uplatom na račun.\n\n## Povrat i reklamacije\n\n[POPUNITI: uslovi povrata u skladu sa Zakonom o zaštiti potrošača — rok za odustanak od ugovora zaključenog na daljinu, način vraćanja robe, troškovi povrata i postupak reklamacije. Preporučuje se provera kod pravnika.]",
    },
    {
      slug: "politika-privatnosti",
      title: "Politika privatnosti",
      content:
        "[POPUNITI PRE POKRETANJA — tekst mora biti usklađen sa Zakonom o zaštiti podataka o ličnosti Republike Srbije. Preporučuje se provera kod pravnika.]\n\n## Rukovalac podacima\n\n[Pun naziv firme, adresa, PIB, MB, kontakt email]\n\n## Koje podatke prikupljamo\n\n- Ime i prezime, telefon, email i adresu za dostavu — radi izvršenja porudžbine\n- Email adresu za newsletter — samo uz vašu saglasnost\n\n## Svrha i pravni osnov obrade\n\n[POPUNITI]\n\n## Rok čuvanja podataka\n\n[POPUNITI]\n\n## Vaša prava\n\n[POPUNITI: pravo na pristup, ispravku, brisanje, prigovor, pritužbu Povereniku...]\n\n## Kolačići\n\nSajt koristi lokalno skladište pregledača isključivo za čuvanje sadržaja korpe i anonimnu statistiku posete (bez kolačića trećih strana).",
    },
    {
      slug: "uslovi-koriscenja",
      title: "Uslovi korišćenja",
      content:
        "[POPUNITI PRE POKRETANJA — opšti uslovi prodaje moraju biti usklađeni sa Zakonom o zaštiti potrošača i Zakonom o elektronskoj trgovini. Preporučuje se provera kod pravnika.]\n\n## Prodavac\n\n[Pun naziv firme, adresa, PIB, MB, kontakt]\n\n## Porudžbina i zaključenje ugovora\n\n[POPUNITI]\n\n## Cene\n\nSve cene su izražene u dinarima (RSD). [POPUNITI: napomena o PDV-u]\n\n## Dostava\n\n[POPUNITI]\n\n## Pravo na odustanak\n\n[POPUNITI]\n\n## Reklamacije\n\n[POPUNITI]",
    },
  ];
  for (const p of pages) await db.page.upsert({ where: { slug: p.slug }, create: p, update: {} });

  // ── FAQ ──
  if ((await db.faqItem.count()) === 0) {
    const faq = [
      ["Kako mogu da poručim?", "Izaberite proizvode, dodajte ih u korpu i popunite kratak formular za dostavu. Registracija nije potrebna."],
      ["Koji su načini plaćanja?", "Možete platiti pouzećem (gotovinom kuriru pri preuzimanju) ili uplatom na naš račun."],
      ["Koliko košta dostava?", "Cena dostave prikazana je u korpi pre potvrde porudžbine. Za porudžbine iznad {{besplatnaDostava}} dostava je besplatna."],
      ["Koliko traje isporuka?", "[POPUNITI: uobičajen rok isporuke]"],
      ["Mogu li da vratim proizvod?", "[POPUNITI: uslovi povrata — videti stranicu Dostava i povrat]"],
      ["Da li su proizvodi pogodni za osetljivu kožu?", "[POPUNITI: proverene informacije o proizvodima. Ne objavljivati tvrdnje koje nisu potvrđene.]"],
    ];
    await db.faqItem.createMany({ data: faq.map(([question, answer], i) => ({ question, answer, position: i })) });
  }

  // ── Example coupon (inactive) ──
  await db.coupon.upsert({
    where: { code: "DOBRODOSLI10" },
    create: { code: "DOBRODOSLI10", description: "Primer kupona — aktivirajte ili obrišite", type: "PERCENT", value: 10, active: false },
    update: {},
  });

  console.log("✔ Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
