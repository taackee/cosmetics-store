# Premium Cosmetics Store — prodavnica + admin panel

Kompletna e-commerce platforma za brend kozmetike za negu tela (pilinzi, losioni, mistovi), pravljena za srpsko tržište (RSD, srpska latinica, pouzeće / uplata na račun).

- **Prodavnica**: početna, prodavnica, kategorije, stranica proizvoda, pretraga, korpa, plaćanje bez registracije, potvrda porudžbine, O nama, Kontakt, Česta pitanja, Dostava i povrat, Politika privatnosti, Uslovi korišćenja.
- **Admin panel** (`/admin`, na srpskom): pregled poslovanja, porudžbine, proizvodi i varijante, kategorije, zalihe sa istorijom, kupci, kuponi, analitika, sadržaj sajta, newsletter, poruke, podešavanja, admin korisnici i uloge.

> Naziv brenda nije zakucan u kodu — podrazumevano je `[BRAND NAME]` i menja se u **Admin → Sadržaj sajta → Brend**.

## Tehnologije

Next.js 15 (App Router, Server Actions) · TypeScript · Tailwind CSS · PostgreSQL · Prisma ORM · Zod · JWT sesije (jose) + bcrypt · Nodemailer (SMTP) · opciono S3/R2 za slike.

## Lokalno pokretanje

Potrebno: Node.js 20+ i PostgreSQL baza (lokalna, Docker, ili besplatna na Neon/Supabase).

```bash
npm install
cp .env.example .env        # popunite DATABASE_URL, DIRECT_URL, AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run db:migrate          # kreira tabele
npm run db:seed             # admin nalog, kategorije, PRIMER-proizvodi, stranice, FAQ
npm run dev                 # http://localhost:3000  ·  admin: http://localhost:3000/admin
```

## Struktura

```
prisma/                schema.prisma, migracije, seed.ts
src/app/(store)/       javni sajt (srpske rute: /shop, /kategorija/[slug], /proizvod/[slug], /korpa, /placanje, /porudzbina/[broj] …)
src/app/admin/         login + (panel)/ — sve admin stranice i server akcije
src/app/api/           cart (cene sa servera), track (analitika), media (slike), admin/* (CSV, obaveštenja)
src/lib/               orders, pricing, payments, email, storage, settings, analytics, auth, validation
src/components/        store/* i admin/*
docs/                  DEPLOYMENT.md, PAYMENTS.md
```

## Ključne odluke

- **Cene i zalihe uvek računa server.** Korpa u pregledaču čuva samo ID varijante i količinu; pri plaćanju se sve ponovo proverava.
- **Porudžbina u jednoj transakciji**: atomsko umanjenje zaliha (nikad ispod nule), brojanje kupona, snimak cena u trenutku kupovine, istorija zaliha, admin obaveštenje.
- **Bez duplih porudžbina**: idempotency ključ po pokušaju + zaključano dugme.
- **Plaćanje karticom se ne prikazuje** dok platni provajder stvarno nije povezan (vidi `docs/PAYMENTS.md`).
- **Email se nikad ne „glumi“**: ako SMTP nije podešen, admin to jasno vidi na dashboardu, u porudžbini i u Podešavanjima → Integracije.
- **Analitika iz baze**: neto prihod, bruto prodaja, popusti, refundacije i *procenjen* profit su jasno razdvojeni (profit samo ako unesete nabavne cene).
- **Slike**: dok nema fotografija, sajt prikazuje elegantne placeholdere u pravim proporcijama. Sve slike se menjaju iz admin panela.
- **Primer-proizvodi** su označeni (`isSampleData`) i sadrže `[POPUNITI]` umesto izmišljenih sastojaka, mirisa ili tvrdnji.

## Pre pokretanja prodaje (checklist)

- [ ] Naziv brenda, logo, kontakt i **podaci o firmi** (naziv, PIB, MB) — Admin → Sadržaj sajta
- [ ] Zamenite primer-proizvode stvarnim (cene, sastojci, fotografije)
- [ ] Popunite **Uslove korišćenja, Politiku privatnosti i Dostavu i povrat** (sva mesta označena `[POPUNITI]`) — preporuka: provera kod pravnika
- [ ] Cena dostave, prag besplatne dostave, broj računa za uplatu — Admin → Podešavanja
- [ ] PDV podešavanje u dogovoru sa knjigovođom
- [ ] SMTP za email obaveštenja
- [ ] Promenite lozinku početnog admin naloga (Moj nalog)

Uputstvo za objavljivanje na domen: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.
