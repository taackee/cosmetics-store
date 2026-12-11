import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Coupon } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { couponProblem } from "@/lib/pricing";
import { EmptyState, Notice, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";

export const metadata = { title: "Popusti i kuponi" };

const dateOpt = z.preprocess((v) => (v ? new Date(`${v}T00:00:00`) : null), z.date().nullable());
const schema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/, "Kod: 3–40 znakova, samo slova bez kvačica, brojevi, - i _."),
  description: z.string().trim().max(200),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.preprocess((v) => parseInt(String(v), 10), z.number().int().min(1, "Vrednost popusta mora biti veća od 0.")),
  minOrder: z.preprocess((v) => parseInt(String(v || 0), 10) || 0, z.number().int().min(0)),
  usageLimit: z.preprocess((v) => (v ? parseInt(String(v), 10) : null), z.number().int().min(1).nullable()),
  startsAt: dateOpt,
  expiresAt: dateOpt,
  active: z.boolean(),
});

async function saveCoupon(id: string | null, fd: FormData) {
  "use server";
  await requireAdmin("MANAGER");
  const parsed = schema.safeParse({ ...Object.fromEntries(fd), active: fd.get("active") === "on" });
  if (!parsed.success) redirect(`/admin/popusti?msg=${encodeURIComponent("Greška: " + parsed.error.issues[0].message)}`);
  const d = parsed.data;
  if (d.type === "PERCENT" && d.value > 100) redirect(`/admin/popusti?msg=${encodeURIComponent("Greška: procenat ne može biti veći od 100.")}`);
  if (d.expiresAt) d.expiresAt = new Date(d.expiresAt.getTime() + 86_399_000); // inclusive end of day
  try {
    if (id) await db.coupon.update({ where: { id }, data: d });
    else await db.coupon.create({ data: d });
  } catch {
    redirect(`/admin/popusti?msg=${encodeURIComponent("Greška: kupon sa ovim kodom već postoji.")}`);
  }
  revalidatePath("/admin/popusti");
  redirect(`/admin/popusti?msg=${encodeURIComponent("Kupon je sačuvan.")}`);
}

async function deleteCoupon(id: string) {
  "use server";
  await requireAdmin("MANAGER");
  await db.coupon.delete({ where: { id } });
  revalidatePath("/admin/popusti");
  redirect(`/admin/popusti?msg=${encodeURIComponent("Kupon je obrisan.")}`);
}

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireAdmin("MANAGER");
  const { msg } = await searchParams;
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHeader title="Popusti i kuponi" description="Kupci unose kod za popust na stranici za plaćanje." />
      {msg && <div className="mb-4"><Notice tone={msg.startsWith("Greška") ? "error" : "success"}>{msg}</Notice></div>}
      <div className="a-card mb-6 overflow-hidden">
        {coupons.length === 0 ? (
          <EmptyState title="Nema kupona" />
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead><tr><th>Kod</th><th>Popust</th><th>Min. iznos</th><th>Važi</th><th>Iskorišćeno</th><th>Status</th><th /></tr></thead>
              <tbody>
                {coupons.map((c) => {
                  const problem = couponProblem(c, Number.MAX_SAFE_INTEGER);
                  return (
                    <tr key={c.id}>
                      <td><span className="font-mono font-medium">{c.code}</span>{c.description && <p className="text-xs text-stone-500">{c.description}</p>}</td>
                      <td>{c.type === "PERCENT" ? `${c.value}%` : formatPrice(c.value)}</td>
                      <td>{c.minOrder ? formatPrice(c.minOrder) : "—"}</td>
                      <td className="text-xs">{c.startsAt ? formatDate(c.startsAt) : "odmah"} – {c.expiresAt ? formatDate(c.expiresAt) : "bez roka"}</td>
                      <td className="tabular-nums">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
                      <td>{problem ? <span className="badge bg-stone-200 text-stone-700">{c.active ? problem.replace("Kupon ", "") : "Neaktivan"}</span> : <span className="badge bg-emerald-100 text-emerald-800">Aktivan</span>}</td>
                      <td>
                        <details>
                          <summary className="cursor-pointer text-xs text-stone-500">Izmeni</summary>
                          <div className="mt-2 w-[520px] max-w-[80vw]">
                            <CouponForm c={c} />
                            <form action={deleteCoupon.bind(null, c.id)} className="mt-2">
                              <SubmitButton className="a-btn-danger py-1 text-xs" confirm="Obrisati kupon?">Obriši</SubmitButton>
                            </form>
                          </div>
                        </details>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="a-card p-5">
        <p className="mb-4 font-medium">Novi kupon</p>
        <CouponForm />
      </div>
    </>
  );
}

function CouponForm({ c }: { c?: Coupon }) {
  const d = (x?: Date | null) => (x ? x.toISOString().slice(0, 10) : "");
  return (
    <form action={saveCoupon.bind(null, c?.id ?? null)} className="grid gap-3 sm:grid-cols-3">
      <div><label className="a-label">Kod</label><input name="code" defaultValue={c?.code} required className="a-input font-mono uppercase" placeholder="npr. LETO15" /></div>
      <div><label className="a-label">Vrsta</label>
        <select name="type" defaultValue={c?.type ?? "PERCENT"} className="a-input"><option value="PERCENT">Procenat (%)</option><option value="FIXED">Fiksni iznos (RSD)</option></select>
      </div>
      <div><label className="a-label">Vrednost</label><input name="value" type="number" min={1} defaultValue={c?.value} required className="a-input" /></div>
      <div><label className="a-label">Minimalan iznos porudžbine (RSD)</label><input name="minOrder" type="number" min={0} defaultValue={c?.minOrder ?? 0} className="a-input" /></div>
      <div><label className="a-label">Važi od</label><input name="startsAt" type="date" defaultValue={d(c?.startsAt)} className="a-input" /></div>
      <div><label className="a-label">Važi do</label><input name="expiresAt" type="date" defaultValue={d(c?.expiresAt)} className="a-input" /></div>
      <div><label className="a-label">Maks. broj korišćenja</label><input name="usageLimit" type="number" min={1} defaultValue={c?.usageLimit ?? ""} className="a-input" placeholder="neograničeno" /></div>
      <div className="sm:col-span-2"><label className="a-label">Interni opis</label><input name="description" defaultValue={c?.description ?? ""} className="a-input" /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> Aktivan</label>
      <div className="sm:col-span-2"><SubmitButton>Sačuvaj kupon</SubmitButton></div>
    </form>
  );
}
