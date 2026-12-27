import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGeocoding, type GeocodingResult } from "@/hooks/use-geocoding";

interface CoordinateSearchProps {
  /** Damit wird beim Oeffnen sofort gesucht */
  initialQuery: string;
  onSelect: (place: GeocodingResult) => Promise<void>;
}

export function CoordinateSearch({
  initialQuery,
  onSelect,
}: CoordinateSearchProps) {
  const {
    suggestions,
    loading,
    failed,
    search,
    searchFallback,
    clearSuggestions,
  } = useGeocoding();
  const [query, setQuery] = useState(initialQuery);
  const [searched, setSearched] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      clearSuggestions();
      return;
    }
    const timer = setTimeout(() => {
      setSearched(text);
      search(text);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, search, clearSuggestions]);

  const nothingFound =
    !loading && suggestions.length === 0 && searched === query.trim();

  return (
    <div className="space-y-2 px-4 pb-2">
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Ort oder Adresse suchen..."
        aria-label="Ort fuer GPS-Koordinaten suchen"
        autoComplete="off"
      />
      {suggestions.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {suggestions.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-sm disabled:opacity-50"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  await onSelect(s);
                  setSaving(false);
                }}
              >
                <MapPin
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                />
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-xs text-muted-foreground">
        {loading && "Suche..."}
        {nothingFound &&
          searched &&
          (failed
            ? "Die Ortssuche antwortet gerade nicht."
            : "Kein Ort gefunden. Versuche es mit Strasse und Ort.")}
        {suggestions.length > 0 &&
          "Es werden nur die Koordinaten uebernommen, dein Text bleibt."}
      </p>
      {nothingFound && searched && failed && (
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full"
          onClick={() => searchFallback(searched)}
        >
          Mit OpenStreetMap suchen
        </Button>
      )}
    </div>
  );
}
