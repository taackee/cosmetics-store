/**
 * Intentional, elegant image placeholder used until real photography is
 * uploaded from the admin panel. Uses line-art motifs — no fake photos.
 */
type Motif = "jar" | "bottle" | "mist" | "botanical" | "ritual";

export function Placeholder({
  motif = "botanical",
  label,
  className = "",
  tone = "cream",
}: {
  motif?: Motif;
  label?: string;
  className?: string;
  tone?: "cream" | "blush" | "ivory";
}) {
  const bg = tone === "blush" ? "bg-blush-200" : tone === "ivory" ? "bg-ivory-200" : "ph-pattern";
  return (
    <div className={`relative flex h-full w-full items-center justify-center overflow-hidden ${bg} ${className}`} role="img" aria-label={label ?? "Fotografija uskoro"}>
      <svg viewBox="0 0 120 120" className="h-[42%] max-h-56 w-auto text-champagne-500/70" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden>
        {motif === "jar" && (
          <>
            <rect x="34" y="38" width="52" height="12" rx="3" />
            <path d="M32 52h56v34a10 10 0 0 1-10 10H42a10 10 0 0 1-10-10V52Z" />
            <path d="M44 72h32M48 78h24" opacity=".6" />
          </>
        )}
        {motif === "bottle" && (
          <>
            <rect x="50" y="18" width="20" height="10" rx="2" />
            <path d="M54 28h12v8H54z" />
            <path d="M42 44a8 8 0 0 1 8-8h20a8 8 0 0 1 8 8v48a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8V44Z" />
            <path d="M50 66h20M53 72h14" opacity=".6" />
          </>
        )}
        {motif === "mist" && (
          <>
            <path d="M54 22h12v6H54zM57 28h6v6h-6zM66 24h10" />
            <path d="M80 20c4 2 4 6 0 8M86 18c6 3 6 9 0 12" opacity=".6" />
            <path d="M44 42a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v52a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6V42Z" />
            <path d="M52 64h16M54 70h12" opacity=".6" />
          </>
        )}
        {motif === "botanical" && (
          <>
            <path d="M60 104V40" />
            <path d="M60 74c-14-2-22-12-22-24 12 2 20 10 22 24ZM60 62c12-2 20-11 20-22-11 2-18 9-20 22ZM60 48c-6-4-8-12-6-20 6 4 8 12 6 20Z" />
            <circle cx="60" cy="104" r="1.5" fill="currentColor" />
          </>
        )}
        {motif === "ritual" && (
          <>
            <circle cx="60" cy="60" r="34" />
            <circle cx="60" cy="60" r="24" opacity=".6" />
            <path d="M60 26v-8M60 102v-8M26 60h-8M102 60h-8" opacity=".5" />
            <path d="M60 46c4 6 4 10 0 14-4-4-4-8 0-14Z" />
          </>
        )}
      </svg>
      {label && (
        <span className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] uppercase tracking-eyebrow text-champagne-600/80">
          {label}
        </span>
      )}
    </div>
  );
}

export function motifForCategory(slug?: string | null): Motif {
  if (!slug) return "botanical";
  if (slug.includes("pilin") ||slug.includes("scrub")) return "jar";
  if (slug.includes("losion") || slug.includes("lotion")) return "bottle";
  if (slug.includes("mist")) return "mist";
  return "botanical";
}

/** Shows an uploaded image when present, otherwise the placeholder. */
export function MediaOrPlaceholder({
  src,
  alt,
  motif,
  label,
  className = "",
  tone,
  priority,
}: {
  src?: string | null;
  alt: string;
  motif?: Motif;
  label?: string;
  className?: string;
  tone?: "cream" | "blush" | "ivory";
  priority?: boolean;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className={`h-full w-full object-cover ${className}`} />;
  }
  return <Placeholder motif={motif} label={label} className={className} tone={tone} />;
}
