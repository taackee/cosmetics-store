import "server-only";
import { headers } from "next/headers";

/**
 * Best-effort in-memory rate limiter (per server instance). Good enough to
 * stop accidental floods / naive bots. For multi-instance deployments with
 * heavy traffic, swap for a shared store (e.g. Upstash Redis).
 */
const buckets = new Map<string, { count: number; reset: number }>();

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function rateLimit(name: string, limit: number, windowMs: number) {
  const key = `${name}:${await clientIp()}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return true;
  }
  b.count++;
  return b.count <= limit;
}
