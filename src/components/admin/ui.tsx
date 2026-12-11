import Link from "next/link";
import type { OrderStatus, PaymentStatus } from "@prisma/client";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONE, formatPrice } from "@/lib/format";
import { RANGE_LABELS } from "@/lib/analytics";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-stone-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, tone }: { label: string; value: string | number; hint?: string; tone?: "warn" | "good" }) {
  return (
    <div className="a-card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
      <p className={`mt-1.5 text-2xl font-semibold tabular-nums ${tone === "warn" ? "text-amber-700" : tone === "good" ? "text-emerald-700" : "text-stone-900"}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge ${ORDER_STATUS_TONE[status]}`}>{ORDER_STATUS_LABELS[status]}</span>;
}
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <span className={`badge ${PAYMENT_STATUS_TONE[status]}`}>{PAYMENT_STATUS_LABELS[status]}</span>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "success" | "error"; children: React.ReactNode }) {
  const c = {
    info: "border-sky-200 bg-sky-50 text-sky-900",
    warn: "border-amber-200 bg-amber-50 text-amber-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-rose-200 bg-rose-50 text-rose-900",
  }[tone];
  return <div className={`rounded-lg border px-4 py-3 text-sm ${c}`}>{children}</div>;
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="font-medium text-stone-800">{title}</p>
      {text && <p className="mt-1 text-sm text-stone-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function RangeFilter({ basePath, range, from, to }: { basePath: string; range: string; from?: string; to?: string }) {
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      {Object.entries(RANGE_LABELS)
        .filter(([k]) => k !== "custom")
        .map(([k, label]) => (
          <Link key={k} href={`${basePath}?range=${k}`} className={`rounded-full border px-3 py-1.5 text-xs ${range === k ? "border-cocoa-600 bg-cocoa-600 text-white" : "border-stone-300 bg-white hover:bg-stone-50"}`}>
            {label}
          </Link>
        ))}
      <form action={basePath} className="flex items-center gap-1.5">
        <input type="hidden" name="range" value="custom" />
        <input type="date" name="from" defaultValue={from} className="a-input w-auto py-1 text-xs" aria-label="Od datuma" />
        <span className="text-xs text-stone-400">–</span>
        <input type="date" name="to" defaultValue={to} className="a-input w-auto py-1 text-xs" aria-label="Do datuma" />
        <button className={`rounded-full border px-3 py-1.5 text-xs ${range === "custom" ? "border-cocoa-600 bg-cocoa-600 text-white" : "border-stone-300 bg-white"}`}>Primeni</button>
      </form>
    </div>
  );
}

/** Simple dependency-free SVG bar chart. */
export function BarChart({ data, format = "money", height = 180 }: { data: { key: string; value: number }[]; format?: "money" | "count"; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / Math.max(1, data.length);
  const label = (k: string) => (k.length === 7 ? k.slice(5) + "/" + k.slice(2, 4) : `${k.slice(8)}.${k.slice(5, 7)}.`);
  const step = Math.ceil(data.length / 10);
  return (
    <div>
      <div className="relative" style={{ height }}>
        <div className="absolute inset-0 flex items-end">
          {data.map((d) => (
            <div key={d.key} className="group relative flex h-full items-end justify-center" style={{ width: `${w}%` }}>
              <div className="w-[70%] rounded-t bg-champagne-400/80 transition group-hover:bg-cocoa-600" style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 2 : 0 }} />
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded bg-stone-900 px-2 py-1 text-[11px] text-white group-hover:block">
                {label(d.key)}: {format === "money" ? formatPrice(d.value) : d.value}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex text-[10px] text-stone-400">
        {data.map((d, i) => (
          <div key={d.key} className="text-center" style={{ width: `${w}%` }}>
            {i % step === 0 ? label(d.key) : ""}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Pagination({ page, pages, makeHref }: { page: number; pages: number; makeHref: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <div className="no-print flex items-center justify-between border-t border-stone-100 px-4 py-3 text-sm">
      <span className="text-stone-500">Strana {page} od {pages}</span>
      <div className="flex gap-2">
        {page > 1 && <Link className="a-btn-secondary py-1" href={makeHref(page - 1)}>← Prethodna</Link>}
        {page < pages && <Link className="a-btn-secondary py-1" href={makeHref(page + 1)}>Sledeća →</Link>}
      </div>
    </div>
  );
}
