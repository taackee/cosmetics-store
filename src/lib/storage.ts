import "server-only";
import { randomUUID } from "crypto";
import { db } from "./db";

/**
 * Image storage abstraction.
 *  - "database" (default): stores bytes in Postgres, served by /api/media/[id]. Zero config, fine for a small catalogue.
 *  - "s3": any S3-compatible storage (AWS S3, Cloudflare R2, Supabase Storage S3, MinIO).
 * Both return a public URL that is stored wherever the image is used.
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"];

export type StoredMedia = { id: string; url: string };

export function mediaUrl(m: { id: string; externalUrl: string | null }) {
  return m.externalUrl ?? `/api/media/${m.id}`;
}

export async function storeUpload(file: File, alt?: string): Promise<StoredMedia> {
  if (!ALLOWED.includes(file.type)) throw new Error("Dozvoljeni formati: JPG, PNG, WEBP, AVIF, SVG.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Slika je veća od 5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const driver = process.env.STORAGE_DRIVER || "database";

  if (driver === "s3") {
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
    const bucket = required("S3_BUCKET");
    const publicBase = required("S3_PUBLIC_URL").replace(/\/$/, "");
    const client = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: !!process.env.S3_ENDPOINT,
      credentials: { accessKeyId: required("S3_ACCESS_KEY_ID"), secretAccessKey: required("S3_SECRET_ACCESS_KEY") },
    });
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const key = `uploads/${new Date().getFullYear()}/${randomUUID()}.${ext}`;
    await client.send(
      new PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes, ContentType: file.type, CacheControl: "public, max-age=31536000, immutable" }),
    );
    const media = await db.media.create({
      data: { filename: file.name, mimeType: file.type, size: file.size, externalUrl: `${publicBase}/${key}`, alt },
    });
    return { id: media.id, url: mediaUrl(media) };
  }

  const media = await db.media.create({
    data: { filename: file.name, mimeType: file.type, size: file.size, data: bytes, alt },
  });
  return { id: media.id, url: mediaUrl(media) };
}

function required(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Nedostaje promenljiva okruženja ${name} za skladištenje slika.`);
  return v;
}

export function isFile(v: FormDataEntryValue | null): v is File {
  return !!v && typeof v === "object" && "arrayBuffer" in v && (v as File).size > 0;
}
