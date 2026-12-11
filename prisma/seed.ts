/**
 * Seeds the database with:
 *  - the first OWNER admin account (from ADMIN_EMAIL / ADMIN_PASSWORD)
 *  - the three initial categories
 *  - clearly-marked SAMPLE products (isSampleData = true) — replace them in the admin panel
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

  // ── Sample products (all values are placeholders, marked as sample data) ──
  const TBD_ING = "[POPUNITI: kompletna lista sastojaka (INCI) — podaci moraju biti provereni pre objave]";
  const TBD_NOTES = "[POPUNITI: mirisne note]";
  const TBD_USE = "[POPUNITI: način upotrebe]";
  const samples = [
    {
      slug: "piling-za-telo-primer-1", sku: "SCRUB-001", cat: "pilinzi-za-telo", featured: true, price: 1990, salePrice: null as number | null,
      name: "Piling za telo — Primer 1",
      short: "Primer proizvoda. Bogat piling za glatku, negovanu kožu i trenutak potpunog opuštanja pod tušem.",
      desc: "Ovo je primer opisa proizvoda koji možete u potpunosti izmeniti u admin panelu.\n\nOpišite kako se proizvod oseća na koži, kakav miris ostavlja i zašto ga vaši kupci vole. Činjenične tvrdnje o sastojcima i dejstvu unesite tek kada ih proverite.",
      variants: [{ name: "Standard", sku: "SCRUB-001-STD", stock: 25 }],
    },
    {
      slug: "piling-za-telo-primer-2", sku: "SCRUB-002", cat: "pilinzi-za-telo", featured: false, price: 1990, salePrice: 1690,
      name: "Piling za telo — Primer 2",
      short: "Primer proizvoda sa akcijskom cenom. Zamenite naziv, opis i cenu stvarnim podacima.",
      desc: "Primer opisa proizvoda. Izmenite ga u admin panelu → Proizvodi.",
      variants: [{ name: "Standard", sku: "SCRUB-002-STD", stock: 4 }],
    },
    {
      slug: "losion-za-telo-primer-1", sku: "LOTION-001", cat: "losioni-za-telo", featured: true, price: 1690, salePrice: null,
      name: "Losion za telo — Primer 1",
      short: "Primer proizvoda. Lagana tekstura koja se brzo upija i ostavlja kožu mekom i mirisnom.",
      desc: "Primer opisa proizvoda sa dve varijante pakovanja. Nazive, cene i zalihe varijanti menjate u admin panelu.",
      variants: [
        { name: "[Pakovanje 1]", sku: "LOTION-001-A", stock: 30 },
        { name: "[Pakovanje 2]", sku: "LOTION-001-B", stock: 12, price: 2490 },
      ],
    },
    {
      slug: "losion-za-telo-primer-2", sku: "LOTION-002", cat: "losioni-za-telo", featured: false, price: 1690, salePrice: null,
      name: "Losion za telo — Primer 2",
      short: "Primer proizvoda. Zamenite stvarnim nazivom, opisom i fotografijama.",
      desc: "Primer opisa proizvoda.",
      variants: [{ name: "Standard", sku: "LOTION-002-STD", stock: 0 }],
    },
    {
      slug: "mist-za-telo-primer-1", sku: "MIST-001", cat: "mistovi-za-telo", featured: true, price: 1490, salePrice: null,
      name: "Mist za telo — Primer 1",
      short: "Primer proizvoda. Lagan oblak mirisa za osveženje tokom celog dana.",
      desc: "Primer opisa proizvoda. Opišite miris i osećaj koji mist ostavlja.",
      variants: [{ name: "Standard", sku: "MIST-001-STD", stock: 40 }],
    },
    {
      slug: "mist-za-telo-primer-2", sku: "MIST-002", cat: "mistovi-za-telo", featured: false, price: 1490, salePrice: null,
      name: "Mist za telo — Primer 2",
      short: "Primer proizvoda. Zamenite stvarnim podacima u admin panelu.",
      desc: "Primer opisa proizvoda.",
      variants: [{ name: "Standard", sku: "MIST-002-STD", stock: 18 }],
    },
  ];
  let pos = 0;
  for (const s of samples) {
    pos++;
    const exists = await db.product.findUnique({ where: { slug: s.slug } });
    if (exists) continue;
    await db.product.create({
      data: {
        slug: s.slug,
        sku: s.sku,
        name: s.name,
        categoryId: catIds[s.cat],
        shortDescription: s.short,
        description: s.desc,
        price: s.price,
        salePrice: s.salePrice,
        ingredients: TBD_ING,
        fragranceNotes: TBD_NOTES,
        usage: TBD_USE,
        status: "ACTIVE",
        featured: s.featured,
        isSampleData: true,
        position: pos,
        variants: {
          create: s.variants.map((v, i) => ({
            name: v.name,
            sku: v.sku,
            price: "price" in v ? (v.price as number) : null,
            stock: v.stock,
            position: i,
            stockMovements: { create: { change: v.stock, stockAfter: v.stock, reason: "INITIAL", note: "Početno stanje (primer)" } },
          })),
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
