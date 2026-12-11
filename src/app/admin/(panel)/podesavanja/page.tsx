import Link from "next/link";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, ROLE_LABELS } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { SETTINGS_SECTIONS } from "@/lib/settings-fields";
import { isEmailConfigured } from "@/lib/email";
import { PAYMENT_PROVIDERS } from "@/lib/payments";
import { formatDate } from "@/lib/format";
import { Notice, PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { SubmitButton } from "@/components/admin/SubmitButton";

export const metadata = { title: "Podešavanja" };

const go = (msg: string): never => redirect(`/admin/podesavanja?tab=korisnici&msg=${encodeURIComponent(msg)}`);

async function createAdmin(fd: FormData) {
  "use server";
  await requireAdmin("OWNER");
  const p = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().toLowerCase().email(),
      role: z.enum(["OWNER", "MANAGER", "STAFF"]),
      password: z.string().min(10, "Lozinka mora imati najmanje 10 znakova.").max(200),
    })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) go("Greška: " + p.error.issues[0].message);
  const d = p.data!;
  try {
    await db.adminUser.create({ data: { name: d.name, email: d.email, role: d.role, passwordHash: await bcrypt.hash(d.password, 12) } });
  } catch {
    go("Greška: korisnik sa tim emailom već postoji.");
  }
  revalidatePath("/admin/podesavanja");
  go("Korisnik je dodat.");
}

async function updateAdmin(userId: string, fd: FormData) {
  "use server";
  const me = await requireAdmin("OWNER");
  const role = z.enum(["OWNER", "MANAGER", "STAFF"]).parse(fd.get("role"));
  const active = fd.get("active") === "on";
  const password = String(fd.get("password") ?? "");
  if (userId === me.id && (!active || role !== "OWNER")) go("Greška: ne možete sebi ukinuti pristup ili ulogu vlasnika.");
  if (role !== "OWNER" || !active) {
    const owners = await db.adminUser.count({ where: { role: "OWNER", active: true, id: { not: userId } } });
    if (owners === 0) go("Greška: mora postojati bar jedan aktivan vlasnik.");
  }
  if (password && password.length < 10) go("Greška: nova lozinka mora imati najmanje 10 znakova.");
  await db.adminUser.update({
    where: { id: userId },
    data: { role, active, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) },
  });
  revalidatePath("/admin/podesavanja");
  go("Korisnik je ažuriran.");
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string; msg?: string }> }) {
  const me = await requireAdmin("OWNER");
  const { tab = "prodavnica", msg } = await searchParams;
  const s = await getSettings();
  const tabs = [...Object.entries(SETTINGS_SECTIONS).map(([k, v]) => [k, v.label] as const), ["korisnici", "Admin korisnici"] as const, ["integracije", "Integracije"] as const];

  return (
    <>
      <PageHeader title="Podešavanja" description="Valuta prodavnice: RSD (srpski dinar)." />
      <nav className="mb-6 flex flex-wrap gap-1 border-b border-stone-200">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`/admin/podesavanja?tab=${k}`} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? "border-cocoa-600 font-medium text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {msg && <div className="mb-4"><Notice tone={msg.startsWith("Greška") ? "error" : "success"}>{msg}</Notice></div>}

      {SETTINGS_SECTIONS[tab] && (
        <SettingsForm key={JSON.stringify(s)} kind="settings" section={tab} groups={SETTINGS_SECTIONS[tab].groups} values={s as unknown as Record<string, Record<string, unknown>>} />
      )}
      {tab === "korisnici" && <AdminUsers meId={me.id} />}
      {tab === "integracije" && <Integrations cardEnabled={s.payments.cardEnabled} />}
    </>
  );
}

async function AdminUsers({ meId }: { meId: string }) {
  const users = await db.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <div className="space-y-6">
      <Notice tone="info">
        <b>Uloge:</b> Vlasnik — sve, uključujući podešavanja i korisnike · Menadžer — porudžbine, proizvodi, sadržaj, popusti, analitika · Zaposleni — porudžbine, proizvodi, zalihe, kupci.
      </Notice>
      <div className="a-card overflow-x-auto">
        <table className="a-table">
          <thead><tr><th>Korisnik</th><th>Poslednja prijava</th><th>Uloga / status / nova lozinka</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><p className="font-medium">{u.name} {u.id === meId && <span className="text-xs text-stone-500">(vi)</span>}</p><p className="text-xs text-stone-500">{u.email}</p></td>
                <td className="text-xs">{u.lastLoginAt ? formatDate(u.lastLoginAt, true) : "—"}</td>
                <td>
                  <form action={updateAdmin.bind(null, u.id)} className="flex flex-wrap items-center gap-2">
                    <select name="role" defaultValue={u.role} className="a-input w-auto py-1 text-xs" aria-label="Uloga">
                      {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" defaultChecked={u.active} /> Aktivan</label>
                    <input name="password" type="password" placeholder="Nova lozinka (opciono)" autoComplete="new-password" className="a-input w-44 py-1 text-xs" />
                    <SubmitButton className="a-btn-secondary py-1 text-xs" pendingText="…">Sačuvaj</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form action={createAdmin} className="a-card grid gap-3 p-5 sm:grid-cols-2">
        <p className="font-medium sm:col-span-2">Novi admin korisnik</p>
        <div><label className="a-label">Ime</label><input name="name" required className="a-input" /></div>
        <div><label className="a-label">Email</label><input name="email" type="email" required className="a-input" /></div>
        <div><label className="a-label">Uloga</label>
          <select name="role" defaultValue="STAFF" className="a-input">{Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <div><label className="a-label">Početna lozinka (min. 10 znakova)</label><input name="password" type="password" required minLength={10} autoComplete="new-password" className="a-input" /></div>
        <div><SubmitButton>Dodaj korisnika</SubmitButton></div>
      </form>
    </div>
  );
}

function Integrations({ cardEnabled }: { cardEnabled: boolean }) {
  const email = isEmailConfigured();
  const storage = process.env.STORAGE_DRIVER || "database";
  const card = PAYMENT_PROVIDERS.find((p) => p.method === "CARD")!;
  const rows: { name: string; ok: boolean; status: string; how: string }[] = [
    { name: "Baza podataka (PostgreSQL)", ok: true, status: "Povezana", how: "DATABASE_URL" },
    {
      name: "Email (SMTP)",
      ok: email,
      status: email ? `Podešen (${process.env.SMTP_HOST})` : "NIJE podešen — emailovi se ne šalju",
      how: "Postavite SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM u okruženju servera (npr. Vercel → Settings → Environment Variables).",
    },
    {
      name: "Skladište slika",
      ok: true,
      status: storage === "s3" ? "S3 kompatibilno skladište" : "Baza podataka (podrazumevano)",
      how: "Za veći broj slika preporučeno je S3/R2: STORAGE_DRIVER=s3 i S3_* promenljive.",
    },
    {
      name: "Online plaćanje karticom",
      ok: card.isConfigured(),
      status: card.isConfigured() ? (cardEnabled ? "Povezano i uključeno" : "Povezano, isključeno u podešavanjima") : "NIJE povezano — kupcima se ne prikazuje",
      how: "Potreban je ugovor sa bankom/platnim provajderom i implementacija adaptera (docs/PAYMENTS.md), zatim CARD_PROVIDER* promenljive.",
    },
    {
      name: "Newsletter provajder",
      ok: !!process.env.NEWSLETTER_WEBHOOK_URL,
      status: process.env.NEWSLETTER_WEBHOOK_URL ? "Prijave se prosleđuju webhook-u" : "Prijave se čuvaju u bazi (Newsletter sekcija)",
      how: "Opciono: NEWSLETTER_WEBHOOK_URL (npr. Zapier/Make ka Mailchimp/Brevo).",
    },
  ];
  return (
    <div className="a-card divide-y divide-stone-100">
      {rows.map((r) => (
        <div key={r.name} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-medium">{r.name}</p>
            <p className="text-xs text-stone-500">{r.how}</p>
          </div>
          <span className={`badge shrink-0 ${r.ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>{r.status}</span>
        </div>
      ))}
    </div>
  );
}
