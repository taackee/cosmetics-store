# Plaćanja

## Šta radi odmah

| Način | Status | Tok |
|---|---|---|
| Pouzeće (`COD`) | ✅ potpuno funkcionalno | Porudžbina → status plaćanja „Čeka uplatu“ → admin označava „Plaćeno“ po prijemu novca od kurira |
| Uplata na račun (`BANK_TRANSFER`) | ✅ potpuno funkcionalno | Kupac dobija podatke za uplatu (primalac, račun, poziv na broj = broj porudžbine) na ekranu i emailom → admin označava „Plaćeno“ |
| Platna kartica (`CARD`) | ⚠️ zahteva provajdera | Nije prikazana kupcima dok nije i uključena u adminu i tehnički povezana |

## Povezivanje kartičnog plaćanja

U Srbiji kartično plaćanje obično ide preko banke ili platnog provajdera (hosted payment page sa 3-D Secure). Potrebno:

1. Ugovor sa bankom/provajderom i test (sandbox) pristupni podaci.
2. Implementacija u `src/lib/payments.ts` → provajder `card`:
   - `initiate(order)` — napravi transakciju kod provajdera i vrati `{ type: "redirect", url }` ka njihovoj stranici za plaćanje.
3. Nova ruta `src/app/api/payments/callback/route.ts` koja:
   - **proverava potpis/hash** odgovora provajdera tajnim ključem (`CARD_PROVIDER_SECRET`),
   - ažurira `paymentStatus` (`PAID` / `FAILED`) i `paymentReference` porudžbine,
   - dodaje `OrderEvent` i preusmerava kupca na `/porudzbina/<broj>?t=<accessToken>`.
4. Promenljive okruženja `CARD_PROVIDER`, `CARD_PROVIDER_MERCHANT_ID`, `CARD_PROVIDER_SECRET`.
5. Admin → Podešavanja → Plaćanje → uključiti „Platne kartice“.

Napomena: kod kartičnog plaćanja razmislite o rezervaciji zaliha — trenutno se zalihe umanjuju pri kreiranju porudžbine; za neuspela plaćanja otkažite porudžbinu (zalihe se automatski vraćaju).
