/**
 * Renders simple admin-editable text:
 *   "## Naslov"  → heading,  "### Podnaslov" → subheading,
 *   "- stavka"   → bullet list, blank line → new paragraph.
 * No HTML is interpreted, so content is safe from injection.
 */
export function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="prose-store">
      {blocks.map((b, i) => {
        const t = b.trim();
        if (!t) return null;
        if (t.startsWith("### ")) return <h3 key={i}>{t.slice(4)}</h3>;
        if (t.startsWith("## ")) return <h2 key={i}>{t.slice(3)}</h2>;
        const lines = t.split("\n");
        if (lines.every((l) => l.trim().startsWith("- "))) {
          return (
            <ul key={i}>
              {lines.map((l, k) => (
                <li key={k}>{l.trim().slice(2)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line">
            {t}
          </p>
        );
      })}
    </div>
  );
}
