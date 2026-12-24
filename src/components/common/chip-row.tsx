interface Chip {
  key: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}

/** Seitlich wischbare Zeile mit Schnellauswahl-Knoepfen unter einem Feld. */
export function ChipRow({ label, chips }: { label: string; chips: Chip[] }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {chips.map((c) => (
        <button
          key={c.key}
          type="button"
          aria-pressed={c.selected}
          className={`h-10 max-w-48 shrink-0 truncate rounded-full border px-4 text-sm font-medium transition-colors ${
            c.selected
              ? "border-primary bg-primary/10"
              : "border-transparent bg-muted"
          }`}
          onClick={c.onSelect}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
