import "server-only";
import { db } from "./db";

const TZ = "Europe/Belgrade";

function tzOffsetMs(d: Date) {
  const local = new Date(d.toLocaleString("en-US", { timeZone: TZ }));
  const utc = new Date(d.toLocaleString("en-US", { timeZone: "UTC" }));
  return local.getTime() - utc.getTime();
}
export function startOfDay(d: Date) {
  const off = tzOffsetMs(d);
  const l = new Date(d.getTime() + off);
  l.setUTCHours(0, 0, 0, 0);
  return new Date(l.getTime() - off);
}
export function dayKey(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d); // YYYY-MM-DD
}
function parseDay(s?: string) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split("-").map(Number);
  return startOfDay(new Date(Date.UTC(y, m - 1, d, 12)));
}

export const RANGE_LABELS: Record<string, string> = {
  today: "Danas",
  "7d": "Poslednjih 7 dana",
  "30d": "Poslednjih 30 dana",
  month: "Ovaj mesec",
  year: "Ova godina",
  custom: "Prilagođeno",
};

export function resolveRange(range = "30d", from?: string, to?: string) {
  const now = new Date();
  const today = startOfDay(now);
  const DAY = 86_400_000;
  let start: Date;
  let end = new Date(today.getTime() + DAY);
  switch (range) {
    case "today":
      start = today;
      break;
    case "7d":
      start = new Date(today.getTime() - 6 * DAY);
      break;
    case "month": {
      const k = dayKey(now).slice(0, 7);
      start = parseDay(`${k}-01`)!;
      break;
    }
    case "year":
      start = parseDay(`${dayKey(now).slice(0, 4)}-01-01`)!;
      break;
    case "custom": {
      const f = parseDay(from);
      const t = parseDay(to);
      if (f && t && f <= t) {
        start = f;
        end = new Date(t.getTime() + DAY);
        break;
      }
      range = "30d";
      start = new Date(today.getTime() - 29 * DAY);
      break;
    }
    default:
      range = "30d";
      start = new Date(today.getTime() - 29 * DAY);
  }
  return { range, start, end, label: RANGE_LABELS[range] };
}

export async function getStats(start: Date, end: Date) {
  const orders = await db.order.findMany({
    where: { createdAt: { gte: start, lt: end } },
    select: {
      id: true,
      createdAt: true,
      status: true,
      paymentStatus: true,
      subtotal: true,
      discount: true,
      shippingFee: true,
      total: true,
      customerId: true,
      items: { select: { productId: true, productName: true, quantity: true, lineTotal: true, unitCost: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const byStatus: Record<string, number> = {};
  for (const o of orders) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;

  const valid = orders.filter((o) => o.status !== "CANCELLED");
  const refundedOrders = valid.filter((o) => o.paymentStatus === "REFUNDED" || o.status === "RETURNED");
  const sum = (arr: typeof orders, f: (o: (typeof orders)[number]) => number) => arr.reduce((a, o) => a + f(o), 0);

  const grossSales = sum(valid, (o) => o.subtotal);
  const discounts = sum(valid, (o) => o.discount);
  const shipping = sum(valid, (o) => o.shippingFee);
  const refunds = sum(refundedOrders, (o) => o.total);
  const totalBilled = sum(valid, (o) => o.total);
  const netRevenue = totalBilled - refunds;
  const collected = sum(
    orders.filter((o) => o.paymentStatus === "PAID"),
    (o) => o.total,
  );
  const aov = valid.length ? Math.round(totalBilled / valid.length) : 0;

  // Estimated profit — only where cost prices are known.
  let costKnownRevenue = 0;
  let cost = 0;
  let itemRevenue = 0;
  const refundedIds = new Set(refundedOrders.map((o) => o.id));
  for (const o of valid) {
    if (refundedIds.has(o.id)) continue;
    for (const i of o.items) {
      itemRevenue += i.lineTotal;
      if (i.unitCost != null) {
        costKnownRevenue += i.lineTotal;
        cost += i.unitCost * i.quantity;
      }
    }
  }
  const costCoverage = itemRevenue ? costKnownRevenue / itemRevenue : 0;
  const estimatedProfit = costKnownRevenue ? costKnownRevenue - cost - Math.round(discounts * (costKnownRevenue / Math.max(1, itemRevenue))) : null;

  // Customers: new (first order ever is in range) vs returning
  const customerIds = [...new Set(valid.map((o) => o.customerId).filter(Boolean))] as string[];
  const earlier = customerIds.length
    ? await db.order.groupBy({ by: ["customerId"], where: { customerId: { in: customerIds }, createdAt: { lt: start }, status: { not: "CANCELLED" } } })
    : [];
  const returningSet = new Set(earlier.map((e) => e.customerId));
  // also count customers with 2+ orders within range as returning
  const counts = new Map<string, number>();
  for (const o of valid) if (o.customerId) counts.set(o.customerId, (counts.get(o.customerId) ?? 0) + 1);
  for (const [id, c] of counts) if (c > 1) returningSet.add(id);
  const returningCustomers = customerIds.filter((id) => returningSet.has(id)).length;
  const newCustomers = customerIds.length - returningCustomers;

  // Products
  const prodMap = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const o of valid)
    for (const i of o.items) {
      const k = i.productId ?? i.productName;
      const e = prodMap.get(k) ?? { name: i.productName, qty: 0, revenue: 0 };
      e.qty += i.quantity;
      e.revenue += i.lineTotal;
      prodMap.set(k, e);
    }
  const products = [...prodMap.values()].sort((a, b) => b.qty - a.qty);

  // Time series
  const DAY = 86_400_000;
  const days = Math.round((end.getTime() - start.getTime()) / DAY);
  const monthly = days > 62;
  const buckets = new Map<string, { revenue: number; orders: number }>();
  if (monthly) {
    const s = dayKey(start).slice(0, 7);
    let [y, m] = s.split("-").map(Number);
    const endKey = dayKey(new Date(end.getTime() - 1)).slice(0, 7);
    for (let i = 0; i < 40; i++) {
      const k = `${y}-${String(m).padStart(2, "0")}`;
      buckets.set(k, { revenue: 0, orders: 0 });
      if (k === endKey) break;
      m++;
      if (m > 12) {
        m = 1;
        y++;
      }
    }
  } else {
    for (let t = start.getTime(); t < end.getTime(); t += DAY) buckets.set(dayKey(new Date(t + DAY / 2)), { revenue: 0, orders: 0 });
  }
  for (const o of valid) {
    const k = monthly ? dayKey(o.createdAt).slice(0, 7) : dayKey(o.createdAt);
    const b = buckets.get(k);
    if (b) {
      b.orders++;
      b.revenue += refundedIds.has(o.id) ? 0 : o.total;
    }
  }
  const series = [...buckets.entries()].map(([key, v]) => ({ key, ...v }));

  return {
    orderCount: orders.length,
    validCount: valid.length,
    byStatus,
    grossSales,
    discounts,
    shipping,
    refunds,
    totalBilled,
    netRevenue,
    collected,
    aov,
    estimatedProfit,
    costCoverage,
    customers: customerIds.length,
    newCustomers,
    returningCustomers,
    products,
    series,
    monthly,
  };
}

export async function getFunnel(start: Date, end: Date) {
  const types = ["page_view", "product_view", "add_to_cart", "checkout_start", "purchase"] as const;
  const out: Record<string, number> = {};
  for (const t of types) {
    const rows = await db.analyticsEvent.groupBy({ by: ["sessionId"], where: { type: t, createdAt: { gte: start, lt: end } } });
    out[t] = rows.length;
  }
  return out as Record<(typeof types)[number], number>;
}
