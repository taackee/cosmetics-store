import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/** Serves images stored by the "database" storage driver. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = await db.media.findUnique({ where: { id } });
  if (!m) return new NextResponse("Not found", { status: 404 });
  if (m.externalUrl) return NextResponse.redirect(m.externalUrl, 301);
  if (!m.data) return new NextResponse("Not found", { status: 404 });
  const headers: Record<string, string> = {
    "Content-Type": m.mimeType,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };
  // SVGs may contain scripts — sandbox them.
  if (m.mimeType === "image/svg+xml") headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
  return new NextResponse(new Uint8Array(m.data), { headers });
}
