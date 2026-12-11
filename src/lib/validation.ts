import { z } from "zod";

const req = (label: string, max = 120) =>
  z
    .string({ required_error: `${label} je obavezno polje.` })
    .trim()
    .min(1, `${label} je obavezno polje.`)
    .max(max, `${label} je predugačko.`);

/** Accepts 06x..., +3816x..., 003816x..., landlines 01x... */
export const serbianPhone = z
  .string({ required_error: "Telefon je obavezan." })
  .trim()
  .refine((v) => {
    const d = v.replace(/[\s\-/().]/g, "");
    return /^(\+381|00381|0)[1-9]\d{6,9}$/.test(d);
  }, "Unesite ispravan broj telefona (npr. 064 123 4567).");

export const cartItemSchema = z.object({
  variantId: z.string().min(1).max(40),
  quantity: z.number().int().min(1).max(99),
});

export const checkoutSchema = z.object({
  idempotencyKey: z.string().uuid("Neispravan zahtev."),
  firstName: req("Ime", 60),
  lastName: req("Prezime", 60),
  phone: serbianPhone,
  email: z.string().trim().toLowerCase().email("Unesite ispravnu email adresu.").max(160),
  city: req("Grad", 80),
  street: req("Ulica", 120),
  streetNumber: req("Broj", 20),
  apartment: z.string().trim().max(60).optional().or(z.literal("")),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Poštanski broj mora imati 5 cifara."),
  deliveryNote: z.string().trim().max(500).optional().or(z.literal("")),
  paymentMethod: z.enum(["COD", "BANK_TRANSFER", "CARD"], { errorMap: () => ({ message: "Izaberite način plaćanja." }) }),
  couponCode: z.string().trim().toUpperCase().max(40).optional().or(z.literal("")),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "Potrebno je da prihvatite uslove kupovine." }) }),
  items: z.array(cartItemSchema).min(1, "Korpa je prazna.").max(50),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Unesite ispravnu email adresu.").max(160),
  firstName: z.string().trim().max(60).optional().or(z.literal("")),
  source: z.string().max(40).optional(),
});

export const contactSchema = z.object({
  name: req("Ime", 80),
  email: z.string().trim().email("Unesite ispravnu email adresu.").max(160),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  message: req("Poruka", 3000),
});

export function firstError(err: z.ZodError) {
  return err.issues[0]?.message ?? "Neispravni podaci.";
}

export function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.join(".");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
