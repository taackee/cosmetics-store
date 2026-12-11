# Objavljivanje na produkciju

Preporučena kombinacija (najjednostavnija): **Vercel** (aplikacija) + **Neon** ili **Supabase** (PostgreSQL). Radi i na bilo kom Node.js serveru (VPS, Railway, Render, Docker).

## 1. Baza podataka

1. Napravite PostgreSQL bazu (npr. Neon → New project, region Frankfurt `eu-central-1`, najbliže Srbiji).
2. Kopirajte dva connection stringa:
   - **pooled** (sa poolerom) → `DATABASE_URL` (dodajte `?pgbouncer=true&connection_limit=5` ako provajder koristi PgBouncer)
   - **direct** → `DIRECT_URL` (koristi se za migracije)

## 2. Promenljive okruženja

Na Vercelu: *Project → Settings → Environment Variables*. Lista i opis su u `.env.example`. Obavezne:

| Promenljiva | Opis |
|---|---|
| `DATABASE_URL`, `DIRECT_URL` | PostgreSQL konekcije |
| `AUTH_SECRET` | nasumičan string, min. 32 znaka: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `NEXT_PUBLIC_SITE_URL` | npr. `https://vas-domen.rs` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | samo za prvi `db:seed` (lozinka min. 10 znakova) |

Preporučene: `SMTP_*` (email), `STORAGE_DRIVER=s3` + `S3_*` (slike van baze).

Nikada ne stavljajte `.env` u git — već je u `.gitignore`.

## 3. Migracije i početni podaci

Lokalno, sa produkcionim `DATABASE_URL`/`DIRECT_URL` u `.env`:

```bash
npm run db:migrate   # prisma migrate deploy
npm run db:seed      # admin nalog + kategorije + primer sadržaj (bezbedno pokrenuti više puta)
```

Za buduće izmene šeme: `npm run db:migrate:dev -- --name opis_izmene` lokalno, commit, pa `npm run db:migrate` na produkciji (ili dodajte `prisma migrate deploy` u build komandu).

## 4. Deploy na Vercel

1. *Add New → Project →* izaberite ovaj GitHub repozitorijum.
2. Framework: Next.js (automatski). Build komanda: `npm run build`.
3. Unesite promenljive okruženja → *Deploy*.
4. *Settings → Domains* → dodajte `vas-domen.rs` i podesite DNS kod registra (A/CNAME zapis po uputstvu Vercela). HTTPS je automatski.

## 5. Email (SMTP)

Bilo koji SMTP provajder (Brevo, Mailgun, Postmark, Amazon SES, Google Workspace):
```
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASSWORD=...
SMTP_FROM="Naziv Brenda <porudzbine@vas-domen.rs>"
```
Podesite SPF/DKIM zapise za domen pošiljaoca (uputstvo provajdera), inače emailovi završavaju u spamu. Proverite u Admin → Podešavanja → Integracije.

## 6. Slike (preporučeno za produkciju)

Podrazumevano se slike čuvaju u bazi (radi odmah, dovoljno za mali katalog). Za bolje performanse koristite Cloudflare R2 / S3 / Supabase Storage:
```
STORAGE_DRIVER=s3
S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=prodavnica
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_PUBLIC_URL=https://cdn.vas-domen.rs
```

## 7. Posle objavljivanja

- Prijavite se na `/admin`, promenite lozinku (Moj nalog), dodajte zaposlene (Podešavanja → Admin korisnici).
- Prođite checklistu iz README-a.
- Napravite jednu test porudžbinu, proverite email i promenu statusa, pa je otkažite (zalihe se vraćaju).
- Uključite automatski backup baze kod provajdera (Neon/Supabase imaju point-in-time recovery).

## Napomene o skaliranju

- Rate limiting je u memoriji jedne instance; za veliki saobraćaj zamenite ga Redis-om (Upstash) u `src/lib/ratelimit.ts`.
- Analitika učitava porudžbine iz izabranog perioda; za desetine hiljada porudžbina pređite na SQL agregacije u `src/lib/analytics.ts`.
- Engleski jezik: svi tekstovi sajta su u podešavanjima/stranicama, pa se lokalizacija dodaje kroz `next-intl` i duplirana podešavanja po jeziku.
