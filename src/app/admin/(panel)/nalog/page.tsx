import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, ROLE_LABELS } from "@/lib/auth";
import { Notice, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";

export const metadata = { title: "Moj nalog" };

async function changePassword(fd: FormData) {
  "use server";
  const me = await requireAdmin();
  const p = z
    .object({ current: z.string().min(1), next: z.string().min(10, "Nova lozinka mora imati najmanje 10 znakova.").max(200), confirm: z.string() })
    .safeParse(Object.fromEntries(fd));
  const go = (m: string): never => redirect(`/admin/nalog?msg=${encodeURIComponent(m)}`);
  if (!p.success) go("Greška: " + p.error.issues[0].message);
  const d = p.data!;
  if (d.next !== d.confirm) go("Greška: nove lozinke se ne poklapaju.");
  if (!(await bcrypt.compare(d.current, me.passwordHash))) go("Greška: trenutna lozinka nije tačna.");
  await db.adminUser.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(d.next, 12) } });
  go("Lozinka je promenjena.");
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const me = await requireAdmin();
  const { msg } = await searchParams;
  return (
    <>
      <PageHeader title="Moj nalog" description={`${me.name} · ${me.email} · ${ROLE_LABELS[me.role]}`} />
      {msg && <div className="mb-4"><Notice tone={msg.startsWith("Greška") ? "error" : "success"}>{msg}</Notice></div>}
      <form action={changePassword} className="a-card max-w-md space-y-3 p-5">
        <p className="font-medium">Promena lozinke</p>
        <div><label className="a-label">Trenutna lozinka</label><input name="current" type="password" required autoComplete="current-password" className="a-input" /></div>
        <div><label className="a-label">Nova lozinka</label><input name="next" type="password" required minLength={10} autoComplete="new-password" className="a-input" /></div>
        <div><label className="a-label">Ponovite novu lozinku</label><input name="confirm" type="password" required autoComplete="new-password" className="a-input" /></div>
        <SubmitButton>Promeni lozinku</SubmitButton>
      </form>
    </>
  );
}
