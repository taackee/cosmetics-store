import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";

export const metadata = { title: "Newsletter" };

async function removeSubscriber(id: string) {
  "use server";
  await requireAdmin("MANAGER");
  await db.newsletterSubscriber.delete({ where: { id } }).catch(() => null);
  revalidatePath("/admin/newsletter");
}

export default async function NewsletterPage() {
  await requireAdmin("MANAGER");
  const subs = await db.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" }, take: 1000 });
  return (
    <>
      <PageHeader
        title="Newsletter"
        description={`${subs.length} pretplatnika. Prijave se čuvaju u bazi; izvezite ih u CSV za uvoz u Mailchimp, Brevo i slično.`}
        actions={<a href="/api/admin/newsletter/export" className="a-btn-secondary">Izvezi CSV</a>}
      />
      <div className="a-card overflow-hidden">
        {subs.length === 0 ? (
          <EmptyState title="Još nema pretplatnika" />
        ) : (
          <table className="a-table">
            <thead><tr><th>Email</th><th>Ime</th><th>Izvor</th><th>Datum</th><th /></tr></thead>
            <tbody>
              {subs.map((s) => (
                <tr key={s.id}>
                  <td>{s.email}</td>
                  <td>{s.firstName ?? "—"}</td>
                  <td className="text-xs text-stone-500">{s.source ?? "—"}</td>
                  <td className="text-xs">{formatDate(s.createdAt, true)}</td>
                  <td>
                    <form action={removeSubscriber.bind(null, s.id)}>
                      <SubmitButton className="text-xs text-rose-700 hover:underline" confirm="Ukloniti pretplatnika?" pendingText="…">Ukloni</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
