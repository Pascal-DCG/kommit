import { useEffect, useRef, useState } from "react";
import { OptionButton } from "@/components/common/option-button";
import { Input } from "@/components/ui/input";
import { favoriteToPlace } from "@/hooks/use-favorite-places";
import { useGeocoding, type GeocodingResult } from "@/hooks/use-geocoding";
import { useGeolocation } from "@/hooks/use-geolocation";
import type { FavoritePlace } from "@/types";

const MAX_SUGGESTIONS = 3;

interface GuidedPlaceStepProps {
  favorites: FavoritePlace[];
  allowGps?: boolean;
  /** place = null: frei getippter Text ohne bekannte Koordinaten */
  onSelect: (text: string, place: GeocodingResult | null) => void;
}

export function GuidedPlaceStep({
  favorites,
  allowGps = false,
  onSelect,
}: GuidedPlaceStepProps) {
  const { suggestions, search, clearSuggestions, reverseGeocode } =
    useGeocoding();
  const { getPosition } = useGeolocation();
  const [text, setText] = useState("");
  const [locating, setLocating] = useState(false);
  const [gpsFailed, setGpsFailed] = useState(false);
  // Zaehlt hoch, sobald eine laufende Standortabfrage nicht mehr gelten soll
  const gpsRun = useRef(0);

  const query = text.trim();

  useEffect(() => {
    if (query.length < 2) {
      clearSuggestions();
      return;
    }
    const timer = setTimeout(() => search(query), 300);
    return () => clearTimeout(timer);
  }, [query, search, clearSuggestions]);

  useEffect(
    () => () => {
      gpsRun.current++;
      clearSuggestions();
    },
    [clearSuggestions],
  );

  const locate = async () => {
    const run = ++gpsRun.current;
    setGpsFailed(false);
    setLocating(true);
    try {
      const pos = await getPosition();
      if (run !== gpsRun.current) return;
      const place = await reverseGeocode(pos.lat, pos.lng);
      if (run !== gpsRun.current) return;
      if (!place.label) throw new Error("Keine Adresse gefunden");
      onSelect(place.label, place);
    } catch {
      if (run === gpsRun.current) setGpsFailed(true);
    } finally {
      if (run === gpsRun.current) setLocating(false);
    }
  };

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (query) onSelect(query, null);
      }}
    >
      {gpsFailed && (
        <p role="alert" className="text-sm text-destructive">
          Dein Standort ist gerade nicht verfuegbar. Tippe den Ort einfach ein.
        </p>
      )}
      {locating && (
        <p role="status" className="text-sm text-muted-foreground">
          Standort wird ermittelt...
        </p>
      )}

      {query ? (
        <>
          {suggestions.slice(0, MAX_SUGGESTIONS).map((s, i) => (
            <OptionButton
              key={i}
              label={s.label}
              onClick={() => onSelect(s.label, s)}
            />
          ))}
          <OptionButton
            label={`„${query}“ uebernehmen`}
            hint="so wie getippt"
            onClick={() => onSelect(query, null)}
          />
        </>
      ) : (
        <>
          {favorites.map((f) => (
            <OptionButton
              key={f.id}
              label={f.name ?? f.label}
              hint={f.name && f.name !== f.label ? f.label : "Gespeicherter Ort"}
              onClick={() => onSelect(f.label, favoriteToPlace(f))}
            />
          ))}
          {allowGps && !locating && (
            <OptionButton
              label="Mein Standort"
              hint="per GPS"
              onClick={locate}
            />
          )}
        </>
      )}

      <Input
        value={text}
        onChange={(e) => {
          gpsRun.current++;
          setLocating(false);
          setGpsFailed(false);
          setText(e.target.value);
        }}
        placeholder={
          favorites.length > 0 ? "Anderer Ort" : "Ort oder Adresse eintippen"
        }
        aria-label="Ort eintippen"
        autoComplete="off"
        enterKeyHint="next"
        className="h-14 rounded-2xl px-5 text-base"
      />
    </form>
  );
}
