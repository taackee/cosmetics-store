"use client";

import { startTransition, useActionState } from "react";
import { saveSection, type SettingsFormState } from "@/app/admin/(panel)/settings-actions";
import type { FieldGroup } from "@/lib/settings-fields";

/** Renders a settings/content section from its field definitions. */
export function SettingsForm({
  kind,
  section,
  groups,
  values,
}: {
  kind: "content" | "settings";
  section: string;
  groups: FieldGroup[];
  values: Record<string, Record<string, unknown>>;
}) {
  const [state, action, pending] = useActionState<SettingsFormState, FormData>(saveSection.bind(null, kind, section), null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="space-y-6"
    >
      {groups.map((g, gi) => (
        <section key={gi} className="a-card p-5">
          <h2 className="font-medium">{g.title}</h2>
          {g.description && <p className="mt-1 text-sm text-stone-500">{g.description}</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {g.fields.map((f) => {
              const name = `${g.group}.${f.key}`;
              const v = values[g.group]?.[f.key];
              const wide = f.type === "textarea" || f.type === "image";
              return (
                <div key={name} className={wide ? "sm:col-span-2" : ""}>
                  {f.type === "checkbox" ? (
                    <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
                      <input type="checkbox" name={name} defaultChecked={!!v} /> {f.label}
                    </label>
                  ) : (
                    <>
                      <label className="a-label" htmlFor={name}>{f.label}</label>
                      {f.type === "textarea" ? (
                        <textarea id={name} name={name} defaultValue={String(v ?? "")} rows={f.rows ?? 3} className="a-input" />
                      ) : f.type === "image" ? (
                        <div className="flex flex-wrap items-center gap-4">
                          <input type="hidden" name={name} defaultValue={String(v ?? "")} />
                          {v ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={String(v)} alt="" className="h-20 w-20 rounded-lg border border-stone-200 object-cover" />
                          ) : (
                            <div className="ph-pattern flex h-20 w-20 items-center justify-center rounded-lg text-[10px] text-stone-500">Nema slike</div>
                          )}
                          <div className="space-y-1">
                            <input id={name} type="file" name={`${name}__file`} accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml" className="block text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-1.5" />
                            {!!v && <label className="flex items-center gap-1 text-xs text-rose-700"><input type="checkbox" name={`${name}__remove`} /> Ukloni sliku (vraća se elegantni placeholder)</label>}
                          </div>
                        </div>
                      ) : (
                        <input id={name} name={name} type={f.type === "number" ? "number" : f.type === "email" ? "email" : "text"} defaultValue={String(v ?? "")} className="a-input" />
                      )}
                    </>
                  )}
                  {f.help && <p className="a-help">{f.help}</p>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <div className="sticky bottom-4 flex items-center gap-3">
        <button className="a-btn-primary shadow-lg" disabled={pending}>{pending ? "Čuvam…" : "Sačuvaj izmene"}</button>
        {state?.ok && !pending && <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-sm text-emerald-800">Sačuvano ✓</span>}
        {state?.error && <span className="rounded-lg bg-rose-50 px-3 py-1.5 text-sm text-rose-800">{state.error}</span>}
      </div>
    </form>
  );
}
