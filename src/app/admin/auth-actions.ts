"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession } from "@/lib/session";
import { clientIp } from "@/lib/ratelimit";

const schema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });
// Pre-computed dummy hash so response time doesn't reveal whether an email exists.
let dummyHash: string | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync("timing-equalizer-not-a-password", 12));

export async function login(_: unknown, fd: FormData): Promise<{ error: string } | null> {
  const parsed = schema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: "Unesite email i lozinku." };
  const { email, password } = parsed.data;
  const ip = await clientIp();

  // Brute-force protection: max 5 failed attempts per email / 15 min, 20 per IP.
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const [byEmail, byIp] = await Promise.all([
    db.loginAttempt.count({ where: { email, success: false, createdAt: { gte: since } } }),
    db.loginAttempt.count({ where: { ip, success: false, createdAt: { gte: since } } }),
  ]);
  if (byEmail >= 5 || byIp >= 20) return { error: "Previše neuspešnih pokušaja. Pokušajte ponovo za 15 minuta." };

  const user = await db.adminUser.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? getDummyHash());
  await db.loginAttempt.create({ data: { email, ip, success: !!(ok && user?.active) } });
  if (!user || !ok || !user.active) return { error: "Pogrešan email ili lozinka." };

  await db.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const token = await signSession({ sub: user.id, role: user.role, name: user.name });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}
