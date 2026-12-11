import type { Metadata } from "next";
import { requireAdmin, ROLE_LABELS } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: { default: "Admin", template: "%s — Admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const s = await getSettings();
  const newOrders = await db.order.count({ where: { status: "NEW" } });
  return (
    <AdminShell brandName={s.brand.name} user={{ name: user.name, email: user.email, role: user.role, roleLabel: ROLE_LABELS[user.role] }} newOrders={newOrders}>
      {children}
    </AdminShell>
  );
}
