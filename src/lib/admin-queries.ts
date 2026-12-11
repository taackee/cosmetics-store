import "server-only";
import type { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "./format";
import { startOfDay } from "./analytics";

export type OrderFilters = { q?: string; status?: string; payment?: string; from?: string; to?: string; page?: string };

export function orderWhere(f: OrderFilters): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};
  const q = f.q?.trim();
  if (q) {
    const digits = q.replace(/\D/g, "");
    where.OR = [
      { number: { contains: q, mode: "insensitive" } },
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      ...(digits.length >= 4 ? [{ phone: { contains: digits.slice(-6) } }] : []),
      ...(q.includes(" ")
        ? [{ AND: [{ firstName: { contains: q.split(" ")[0], mode: "insensitive" as const } }, { lastName: { contains: q.split(" ").slice(1).join(" "), mode: "insensitive" as const } }] }]
        : []),
    ];
  }
  if (f.status && f.status in ORDER_STATUS_LABELS) where.status = f.status as OrderStatus;
  if (f.payment && f.payment in PAYMENT_STATUS_LABELS) where.paymentStatus = f.payment as PaymentStatus;
  const created: Prisma.DateTimeFilter = {};
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) created.gte = startOfDay(new Date(`${f.from}T12:00:00Z`));
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) created.lt = new Date(startOfDay(new Date(`${f.to}T12:00:00Z`)).getTime() + 86_400_000);
  if (created.gte || created.lt) where.createdAt = created;
  return where;
}

export function toCsv(rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // CSV/formula injection protection
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM so Excel opens UTF-8 (č, ć, š, ž, đ) correctly
  return "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
}
