import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";

export const metadata = { title: "Poruke" };

async function toggleHandled(id: string) {
  "use server";
  await requireAdmin();
  const m = await db.contactMessage.findUniqueOrThrow({ where: { id } });
  await db.contactMessage.update({ where: { id }, data: { handled: !m.handled } });
  revalidatePath("/admin/poruke");
}

export default async function MessagesPage() {
  await requireAdmin();
  const msgs = await db.contactMessage.findMany({ orderBy: [{ handled: "asc" }, { createdAt: "desc" }], take: 200 });
  return (
    <>
      <PageHeader title="Poruke sa kontakt forme" description={`${msgs.filter((m) => !m.handled).length} nerešenih`} />
      <div className="space-y-3">
        {msgs.length === 0 && <div className="a-card"><EmptyState title="Nema poruka" /></div>}
        {msgs.map((m) => (
          <div key={m.id} className={`a-card p-4 ${m.handled ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{m.name}</p>
                <p className="text-xs text-stone-500">
                  <a href={`mailto:${m.email}`} className="hover:underline">{m.email}</a>
                  {m.phone && ` · ${m.phone}`} · {formatDate(m.createdAt, true)}
                </p>
              </div>
              <form action={toggleHandled.bind(null, m.id)}>
                <SubmitButton className="a-btn-secondary py-1 text-xs" pendingText="…">{m.handled ? "Vrati u nerešene" : "Označi kao rešeno"}</SubmitButton>
              </form>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>
          </div>
        ))}
      </div>
    </>
  );
}
