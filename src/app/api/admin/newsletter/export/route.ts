import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentAdmin, hasRole } from "@/lib/auth";
import { toCsv } from "@/lib/admin-queries";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin || !hasRole(admin.role, "MANAGER")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const subs = await db.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } });
  const csv = toCsv([["email", "first_name", "source", "created_at"], ...subs.map((s) => [s.email, s.firstName, s.source, s.createdAt.toISOString()])]);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
