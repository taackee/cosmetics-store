"use client";

import { MinusIcon, PlusIcon } from "../icons";

export function QtyControl({
  value,
  onChange,
  max = 99,
  small,
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  small?: boolean;
}) {
  const h = small ? "h-9" : "h-12";
  return (
    <div className={`inline-flex ${h} items-center rounded-full border border-cream-400 bg-white/70`}>
      <button type="button" className="flex h-full w-10 items-center justify-center rounded-l-full hover:bg-cream" onClick={() => onChange(value - 1)} aria-label="Smanji količinu">
        <MinusIcon width={16} height={16} />
      </button>
      <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">{value}</span>
      <button
        type="button"
        className="flex h-full w-10 items-center justify-center rounded-r-full hover:bg-cream disabled:opacity-40"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Povećaj količinu"
      >
        <PlusIcon width={16} height={16} />
      </button>
    </div>
  );
}
