import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";
import { orderWhere, toCsv } from "@/lib/admin-queries";
import { formatDate, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/format";

export async function GET(req: Request) {
  if (!(await getCurrentAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const orders = await db.order.findMany({ where: orderWhere(params), orderBy: { createdAt: "desc" }, include: { items: true }, take: 10_000 });
  const rows = [
    ["Broj", "Datum", "Ime", "Prezime", "Telefon", "Email", "Grad", "Poštanski broj", "Ulica", "Broj", "Stan", "Stavke", "Međuzbir", "Popust", "Kupon", "Dostava", "Ukupno", "Način plaćanja", "Status plaćanja", "Status", "Napomena kupca", "Interna napomena"],
    ...orders.map((o) => [
      o.number,
      formatDate(o.createdAt, true),
      o.firstName,
      o.lastName,
      o.phone,
      o.email,
      o.city,
      o.postalCode,
      o.street,
      o.streetNumber,
      o.apartment,
      o.items.map((i) => `${i.productName}${i.variantName ? ` (${i.variantName})` : ""} x${i.quantity}`).join("; "),
      o.subtotal,
      o.discount,
      o.couponCode,
      o.shippingFee,
      o.total,
      PAYMENT_METHOD_LABELS[o.paymentMethod],
      PAYMENT_STATUS_LABELS[o.paymentStatus],
      ORDER_STATUS_LABELS[o.status],
      o.deliveryNote,
      o.internalNote,
    ]),
  ];
  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="porudzbine-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
