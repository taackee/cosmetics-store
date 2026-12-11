import "server-only";
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { defaultSettings, type Settings, type SettingsGroup } from "./settings-defaults";
import { formatPrice } from "./format";

/** Reads all settings (merged with defaults). Cached per request. */
export const getSettings = cache(async (): Promise<Settings> => {
  const merged = structuredClone(defaultSettings) as Settings;
  try {
    const rows = await db.setting.findMany();
    for (const row of rows) {
      const key = row.key as SettingsGroup;
      if (key in merged && row.value && typeof row.value === "object") {
        Object.assign(merged[key] as object, row.value as object);
      }
    }
  } catch (e) {
    console.error("[settings] could not load settings, using defaults", e);
  }
  return merged;
});

export async function saveSettingsGroup<K extends SettingsGroup>(group: K, value: Partial<Settings[K]>) {
  const existing = await db.setting.findUnique({ where: { key: group } });
  const next = { ...((existing?.value as object) ?? {}), ...value } as Prisma.InputJsonObject;
  await db.setting.upsert({
    where: { key: group },
    create: { key: group, value: next },
    update: { value: next },
  });
}

/** Replaces {{placeholders}} used in editable copy. */
export function fillPlaceholders(text: string, settings: Settings, extra: Record<string, string> = {}) {
  const vars: Record<string, string> = {
    brend: settings.brand.name,
    besplatnaDostava: formatPrice(settings.shipping.freeThreshold),
    kontaktEmail: settings.contact.email,
    ...extra,
  };
  return text.replace(/\{\{(\w+)\}\}/g, (m, k) => vars[k] ?? m);
}
