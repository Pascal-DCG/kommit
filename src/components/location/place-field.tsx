import { useState } from "react";
import { Star } from "lucide-react";
import { Label } from "@/components/ui/label";
import { AutocompleteInput } from "@/components/location/autocomplete-input";
import { resolvePlace, type GeocodingResult } from "@/hooks/use-geocoding";
import type { FavoritePlace } from "@/types";

interface PlaceFieldProps {
  id: string;
  label: string;
  placeholder?: string;
  text: string;
  /** Ort mit Koordinaten; null, solange der Text frei getippt ist */
  place: GeocodingResult | null;
  onChange: (text: string, place: GeocodingResult | null) => void;
  favorites: FavoritePlace[];
  onAddFavorite: (place: GeocodingResult) => Promise<void>;
  onRemoveFavorite: (id: string) => Promise<void>;
  /** Zusaetzlicher Button neben dem Feld (z.B. GPS) */
  action?: React.ReactNode;
}

export function PlaceField({
  id,
  label,
  placeholder,
  text,
  place,
  onChange,
  favorites,
  onAddFavorite,
  onRemoveFavorite,
  action,
}: PlaceFieldProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const current = text.trim();
  const saved = favorites.find((f) => f.label === current);

  const toggleFavorite = async () => {
    setError("");
    setSaving(true);
    try {
      if (saved) {
        await onRemoveFavorite(saved.id);
      } else {
        await onAddFavorite(place ?? (await resolvePlace(current)));
      }
    } catch {
      setError(
        saved
          ? "Favorit konnte nicht entfernt werden."
          : "Favorit konnte nicht gespeichert werden.",
      );
    } finally {
      setSaving(false);
    }
  };

  const selectFavorite = (f: FavoritePlace) => {
    // Ohne Koordinaten: null, damit beim Absenden erneut gesucht wird
    const known = f.lat !== null && f.lng !== null;
    onChange(
      f.label,
      known ? { label: f.label, city: f.city, lat: f.lat, lng: f.lng } : null,
    );
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <AutocompleteInput
            id={id}
            value={text}
            onChange={(v) => onChange(v, v === place?.label ? place : null)}
            onSelect={(r) => onChange(r.label, r)}
            placeholder={placeholder}
            className="pr-11"
          />
          {current && (
            <button
              type="button"
              className="absolute right-0 top-0 flex h-10 w-11 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              onClick={toggleFavorite}
              disabled={saving}
              aria-pressed={!!saved}
              aria-label={
                saved ? "Aus Favoriten entfernen" : "Als Favorit speichern"
              }
            >
              <Star
                className={`h-5 w-5 transition-transform duration-200 motion-reduce:transition-none ${
                  saved
                    ? "scale-110 fill-primary text-primary"
                    : "text-muted-foreground"
                }`}
              />
            </button>
          )}
        </div>
        {action}
      </div>

      {favorites.length > 0 && (
        <div
          role="group"
          aria-label={`Favoriten: ${label}`}
          className="flex gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {favorites.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={f.id === saved?.id}
              className={`h-10 max-w-48 shrink-0 truncate rounded-full border px-4 text-sm font-medium transition-colors ${
                f.id === saved?.id
                  ? "border-primary bg-primary/10"
                  : "border-transparent bg-muted"
              }`}
              onClick={() => selectFavorite(f)}
            >
              {f.name ?? f.label}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
