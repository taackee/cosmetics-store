"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { saveSettingsGroup } from "@/lib/settings";
import { CONTENT_SECTIONS, SETTINGS_SECTIONS } from "@/lib/settings-fields";
import { isFile, storeUpload } from "@/lib/storage";
import type { SettingsGroup } from "@/lib/settings-defaults";

export type SettingsFormState = { ok?: boolean; error?: string; at?: number } | null;

/** Saves one section (content or settings) using its field definitions for validation. */
export async function saveSection(kind: "content" | "settings", section: string, _: SettingsFormState, fd: FormData): Promise<SettingsFormState> {
  await requireAdmin(kind === "settings" ? "OWNER" : "MANAGER");
  const def = (kind === "settings" ? SETTINGS_SECTIONS : CONTENT_SECTIONS)[section];
  if (!def) return { error: "Nepoznata sekcija." };

  const updates = new Map<SettingsGroup, Record<string, unknown>>();
  try {
    for (const g of def.groups) {
      const obj = updates.get(g.group) ?? {};
      for (const f of g.fields) {
        const name = `${g.group}.${f.key}`;
        const raw = fd.get(name);
        switch (f.type) {
          case "checkbox":
            obj[f.key] = raw === "on";
            break;
          case "number": {
            const n = Number(String(raw ?? "").replace(",", "."));
            if (!Number.isFinite(n) || n < 0 || n > 100_000_000) throw new Error(`„${f.label}“ mora biti pozitivan broj.`);
            obj[f.key] = Math.round(n);
            break;
          }
          case "email": {
            const v = String(raw ?? "").trim();
            if (v && !z.string().email().safeParse(v).success && !v.includes("[")) throw new Error(`„${f.label}“ nije ispravna email adresa.`);
            obj[f.key] = v;
            break;
          }
          case "url": {
            const v = String(raw ?? "").trim();
            if (v && !/^https?:\/\//i.test(v)) throw new Error(`„${f.label}“ mora počinjati sa https://`);
            obj[f.key] = v;
            break;
          }
          case "image": {
            const file = fd.get(`${name}__file`);
            if (fd.get(`${name}__remove`) === "on") obj[f.key] = "";
            else if (isFile(file)) obj[f.key] = (await storeUpload(file, f.label)).url;
            else obj[f.key] = String(raw ?? "");
            break;
          }
          default:
            obj[f.key] = String(raw ?? "").slice(0, 20_000);
        }
      }
      updates.set(g.group, obj);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Greška pri čuvanju." };
  }
  for (const [group, value] of updates) await saveSettingsGroup(group, value as never);
  revalidatePath("/", "layout");
  return { ok: true, at: Date.now() };
}
