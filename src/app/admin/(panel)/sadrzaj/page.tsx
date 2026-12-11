import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { CONTENT_SECTIONS } from "@/lib/settings-fields";
import { EDITABLE_PAGES } from "@/lib/pages";
import { Notice, PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { SubmitButton } from "@/components/admin/SubmitButton";

export const metadata = { title: "Sadržaj sajta" };

async function savePage(slug: string, fd: FormData) {
  "use server";
  await requireAdmin("MANAGER");
  const d = z
    .object({ title: z.string().trim().min(1).max(160), content: z.string().max(100_000), seoTitle: z.string().trim().max(160), seoDescription: z.string().trim().max(300) })
    .parse(Object.fromEntries(fd));
  await db.page.upsert({
    where: { slug },
    create: { slug, ...d, seoTitle: d.seoTitle || null, seoDescription: d.seoDescription || null },
    update: { ...d, seoTitle: d.seoTitle || null, seoDescription: d.seoDescription || null },
  });
  revalidatePath("/", "layout");
  redirect(`/admin/sadrzaj?tab=stranice&page=${slug}&msg=${encodeURIComponent("Stranica je sačuvana.")}`);
}

async function saveFaq(id: string | null, fd: FormData) {
  "use server";
  await requireAdmin("MANAGER");
  const d = z
    .object({ question: z.string().trim().min(3).max(300), answer: z.string().trim().min(1).max(5000), position: z.preprocess((v) => Number(v) || 0, z.number().int()), active: z.boolean() })
    .parse({ ...Object.fromEntries(fd), active: fd.get("active") === "on" });
  if (id) await db.faqItem.update({ where: { id }, data: d });
  else await db.faqItem.create({ data: d });
  revalidatePath("/cesta-pitanja");
  redirect(`/admin/sadrzaj?tab=faq&msg=${encodeURIComponent("Pitanje je sačuvano.")}`);
}

async function deleteFaq(id: string) {
  "use server";
  await requireAdmin("MANAGER");
  await db.faqItem.delete({ where: { id } });
  revalidatePath("/cesta-pitanja");
  redirect(`/admin/sadrzaj?tab=faq&msg=${encodeURIComponent("Pitanje je obrisano.")}`);
}

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string; msg?: string }> }) {
  await requireAdmin("MANAGER");
  const { tab = "brend", page: pageSlug = "o-nama", msg } = await searchParams;
  const s = await getSettings();
  const tabs = [...Object.entries(CONTENT_SECTIONS).map(([k, v]) => [k, v.label] as const), ["stranice", "Stranice"] as const, ["faq", "Česta pitanja"] as const];

  return (
    <>
      <PageHeader title="Sadržaj sajta" description="Sve tekstove i slike na sajtu menjate ovde — bez programiranja." />
      <nav className="mb-6 flex flex-wrap gap-1 border-b border-stone-200">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`/admin/sadrzaj?tab=${k}`} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? "border-cocoa-600 font-medium text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {msg && <div className="mb-4"><Notice tone="success">{msg}</Notice></div>}

      {CONTENT_SECTIONS[tab] && (
        <SettingsForm key={JSON.stringify(s)} kind="content" section={tab} groups={CONTENT_SECTIONS[tab].groups} values={s as unknown as Record<string, Record<string, unknown>>} />
      )}

      {tab === "stranice" && <PagesEditor slug={pageSlug} />}
      {tab === "faq" && <FaqEditor />}
    </>
  );
}

async function PagesEditor({ slug }: { slug: string }) {
  const valid = EDITABLE_PAGES.find((p) => p.slug === slug) ?? EDITABLE_PAGES[0];
  const page = await db.page.findUnique({ where: { slug: valid.slug } });
  return (
    <div className="grid gap-6 lg:grid-cols-4">
      <ul className="a-card h-fit divide-y divide-stone-100">
        {EDITABLE_PAGES.map((p) => (
          <li key={p.slug}>
            <Link href={`/admin/sadrzaj?tab=stranice&page=${p.slug}`} className={`block px-4 py-2.5 text-sm ${p.slug === valid.slug ? "bg-stone-100 font-medium" : "hover:bg-stone-50"}`}>{p.label}</Link>
          </li>
        ))}
      </ul>
      <form key={page?.updatedAt.toISOString()} action={savePage.bind(null, valid.slug)} className="a-card space-y-4 p-5 lg:col-span-3">
        <div><label className="a-label">Naslov stranice</label><input name="title" defaultValue={page?.title ?? valid.label} className="a-input" required /></div>
        <div>
          <label className="a-label">Sadržaj</label>
          <textarea name="content" defaultValue={page?.content ?? ""} rows={22} className="a-input font-mono text-[13px]" />
          <p className="a-help">Formatiranje: prazan red = novi pasus · „## Naslov“ = podnaslov · „- stavka“ = lista. Tekst označen sa [POPUNITI] zamenite tačnim podacima pre pokretanja.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="a-label">SEO naslov</label><input name="seoTitle" defaultValue={page?.seoTitle ?? ""} className="a-input" /></div>
          <div><label className="a-label">SEO opis</label><input name="seoDescription" defaultValue={page?.seoDescription ?? ""} className="a-input" /></div>
        </div>
        <div className="flex gap-2">
          <SubmitButton>Sačuvaj stranicu</SubmitButton>
          <Link href={`/${valid.slug}`} target="_blank" className="a-btn-secondary">Pogledaj</Link>
        </div>
      </form>
    </div>
  );
}

async function FaqEditor() {
  const items = await db.faqItem.findMany({ orderBy: { position: "asc" } });
  return (
    <div className="space-y-4">
      {items.map((f) => (
        <div key={f.id} className="a-card p-4">
          <form action={saveFaq.bind(null, f.id)} className="grid gap-3 sm:grid-cols-6">
            <div className="sm:col-span-5"><label className="a-label">Pitanje</label><input name="question" defaultValue={f.question} className="a-input" /></div>
            <div><label className="a-label">Redosled</label><input name="position" type="number" defaultValue={f.position} className="a-input" /></div>
            <div className="sm:col-span-6"><label className="a-label">Odgovor</label><textarea name="answer" defaultValue={f.answer} rows={3} className="a-input" /></div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="active" defaultChecked={f.active} /> Prikazano na sajtu</label>
            <div className="sm:col-span-4 sm:text-right"><SubmitButton className="a-btn-secondary">Sačuvaj</SubmitButton></div>
          </form>
          <form action={deleteFaq.bind(null, f.id)} className="mt-2"><SubmitButton className="text-xs text-rose-700 hover:underline" confirm="Obrisati pitanje?">Obriši</SubmitButton></form>
        </div>
      ))}
      <div className="a-card p-4">
        <p className="mb-3 font-medium">Novo pitanje</p>
        <form action={saveFaq.bind(null, null)} className="grid gap-3">
          <input name="question" placeholder="Pitanje" className="a-input" required />
          <textarea name="answer" placeholder="Odgovor" rows={3} className="a-input" required />
          <input type="hidden" name="position" value={items.length} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked /> Prikazano na sajtu</label>
          <div><SubmitButton>Dodaj pitanje</SubmitButton></div>
        </form>
      </div>
    </div>
  );
}
