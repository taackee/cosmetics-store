import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminRole } from "@prisma/client";
import { db } from "./db";
import { SESSION_COOKIE, verifySession } from "./session";

const RANK: Record<AdminRole, number> = { STAFF: 1, MANAGER: 2, OWNER: 3 };

export async function getCurrentAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  // Always re-check the DB so deactivated users / role changes take effect immediately.
  const user = await db.adminUser.findUnique({ where: { id: session.sub } });
  if (!user || !user.active) return null;
  return user;
}

/** Use in admin pages and server actions. Redirects to login if not authenticated. */
export async function requireAdmin(minRole: AdminRole = "STAFF") {
  const user = await getCurrentAdmin();
  if (!user) redirect("/admin/login");
  if (RANK[user.role] < RANK[minRole]) {
    throw new Error("Nemate dozvolu za ovu radnju.");
  }
  return user;
}

export function hasRole(role: AdminRole, minRole: AdminRole) {
  return RANK[role] >= RANK[minRole];
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  OWNER: "Vlasnik",
  MANAGER: "Menadžer",
  STAFF: "Zaposleni",
};
