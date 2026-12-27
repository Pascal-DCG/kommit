import { useEffect, useState } from "react";
import { MapPin, MapPinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  resolvePlace,
  useGeocoding,
  type GeocodingResult,
} from "@/hooks/use-geocoding";
import type { FavoritePlace, FavoritePlaceUpdate } from "@/types";

const MAX_NAME_LENGTH = 40;

interface FavoriteEditorProps {
  favorite: FavoritePlace;
  /** Orte der anderen Favoriten: jeder Ort nur einmal */
  otherLabels: string[];
  onSave: (updates: FavoritePlaceUpdate) => Promise<void>;
  onCancel: () => void;
}

/** Eigener Name und Ort samt Koordinaten in einem Schritt */
export function FavoriteEditor({
  favorite,
  otherLabels,
  onSave,
  onCancel,
}: FavoriteEditorProps) {
  const {
    suggestions,
    loading,
    failed,
    search,
    searchFallback,
    clearSuggestions,
  } = useGeocoding();
  const hadCoordinates = favorite.lat !== null && favorite.lng !== null;
  const [name, setName] = useState(favorite.name ?? "");
  const [text, setText] = useState(favorite.label);
  // Angetippter Vorschlag; null, solange der Text von Hand getippt ist
  const [place, setPlace] = useState<GeocodingResult | null>(null);
  const [searched, setSearched] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const query = text.trim();
  const unchanged = query === favorite.label && !place;
  // Ohne Koordinaten gleich beim Oeffnen Vorschlaege anbieten
  const wantsSearch =
    !place && query.length >= 2 && (!unchanged || !hadCoordinates);

  useEffect(() => {
    if (!wantsSearch) {
      clearSuggestions();
      return;
    }
    const timer = setTimeout(() => {
      setSearched(query);
      search(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, wantsSearch, search, clearSuggestions]);

  const pick = (s: GeocodingResult) => {
    // Eigener Text ohne Koordinaten ("Scheune") soll nicht verloren gehen
    if (!name.trim() && !hadCoordinates && favorite.label !== s.label) {
      setName(favorite.label.slice(0, MAX_NAME_LENGTH));
    }
    setPlace(s);
    setText(s.label);
    setError("");
  };

  const submit = async () => {
    if (!query) return;
    if (otherLabels.includes(query)) {
      setError("Diesen Ort hast du schon gespeichert.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const updates: FavoritePlaceUpdate = { name: name.trim() || null };
      if (!unchanged) {
        const { label, city, lat, lng, address } =
          place ?? (await resolvePlace(query));
        Object.assign(updates, {
          label,
          city,
          lat,
          lng,
          address: address ?? null,
        });
      }
      await onSave(updates);
    } catch {
      setError("Das hat nicht geklappt. Bitte versuche es nochmal.");
      setSaving(false);
    }
  };

  const hasCoordinates = place ? place.lat !== null : unchanged && hadCoordinates;
  const nothingFound =
    wantsSearch && !loading && suggestions.length === 0 && searched === query;
  const Icon = hasCoordinates ? MapPin : MapPinOff;

  return (
    <form
      className="space-y-3 px-4 py-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <div className="space-y-1">
        <label htmlFor="favorite-name" className="text-xs text-muted-foreground">
          Eigener Name
        </label>
        <Input
          id="favorite-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`z.B. ${favorite.label}`}
          maxLength={MAX_NAME_LENGTH}
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="favorite-place"
          className="text-xs text-muted-foreground"
        >
          Ort
        </label>
        <Input
          id="favorite-place"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPlace(null);
            setError("");
          }}
          placeholder="Ort oder Adresse eintippen"
          autoComplete="off"
        />
        {wantsSearch && suggestions.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {suggestions.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  className="min-h-11 w-full break-words px-3 py-2 text-left text-sm"
                  onClick={() => pick(s)}
                >
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p
          role="status"
          className="flex items-start gap-1 pt-1 text-xs text-muted-foreground"
        >
          {(hasCoordinates || !wantsSearch) && (
            <Icon
              aria-hidden
              className={`mt-0.5 h-3 w-3 shrink-0 ${hasCoordinates ? "text-success" : ""}`}
            />
          )}
          {hasCoordinates
            ? unchanged && favorite.address && favorite.address !== query
              ? favorite.address
              : "Mit GPS-Koordinaten"
            : !wantsSearch
              ? "Ohne GPS-Koordinaten"
              : nothingFound
                ? failed
                  ? "Die Ortssuche antwortet gerade nicht."
                  : "Kein Ort gefunden. Versuche es mit Strasse und Ort."
                : suggestions.length > 0
                  ? "Tippe auf den passenden Ort."
                  : "Suche..."}
        </p>
        {nothingFound && failed && (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            onClick={() => searchFallback(query)}
          >
            Mit OpenStreetMap suchen
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1"
          onClick={onCancel}
        >
          Abbrechen
        </Button>
        <Button
          type="submit"
          className="h-11 flex-1"
          disabled={saving || !query}
        >
          {saving ? "Speichert..." : "Speichern"}
        </Button>
      </div>
    </form>
  );
}
