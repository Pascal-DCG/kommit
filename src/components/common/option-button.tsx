interface OptionButtonProps {
  label: string;
  hint?: string;
  onClick: () => void;
  className?: string;
}

/** Grosse Antwort-Schaltflaeche der gefuehrten Eingabe */
export function OptionButton({
  label,
  hint,
  onClick,
  className = "",
}: OptionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[60px] w-full break-words rounded-2xl border bg-card px-5 py-2.5 text-left text-lg font-semibold leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:border-primary active:bg-primary/10 ${className}`}
    >
      {label}
      {hint && (
        <span className="block text-sm font-normal text-muted-foreground">
          {hint}
        </span>
      )}
    </button>
  );
}
