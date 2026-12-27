import { useCallback, useRef, useState } from "react";

export interface GeocodingResult {
  label: string;
  city: string;
  /** null = Freitext, zu dem keine Koordinaten gefunden wurden */
  lat: number | null;
  lng: number | null;
}

const PHOTON_URL = "https://photon.komoot.io/api/";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse";

interface PhotonFeature {
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
  };
  geometry: { coordinates: [number, number] };
}

async function fetchPlaces(
  query: string,
  signal: AbortSignal,
): Promise<GeocodingResult[]> {
  const params = new URLSearchParams({
    q: query,
    limit: "5",
    lang: "de",
    lat: "48.0",
    lon: "7.85",
  });

  const response = await fetch(`${PHOTON_URL}?${params}`, { signal });
  const data: { features: PhotonFeature[] } = await response.json();

  return data.features.map((feature) => {
    const p = feature.properties;
    const parts = [
      p.name,
      p.street && p.housenumber ? `${p.street} ${p.housenumber}` : p.street,
      p.city || p.town || p.village,
    ].filter(Boolean);

    return {
      label: [...new Set(parts)].join(", "),
      city: p.city || p.town || p.village || p.state || "",
      lat: feature.geometry.coordinates[1],
      lng: feature.geometry.coordinates[0],
    };
  });
}

/**
 * Macht aus frei getipptem Text einen Ort. Der Text bleibt als Label erhalten;
 * Koordinaten (fuers Matching) kommen vom besten Treffer. Schlaegt die Suche
 * fehl, wird der Ort ohne Koordinaten zurueckgegeben — nie ein Fehler.
 */
export async function resolvePlace(text: string): Promise<GeocodingResult> {
  const label = text.trim();
  try {
    const [best] = await fetchPlaces(label, AbortSignal.timeout(4000));
    if (best) return { ...best, label, city: best.city || label };
  } catch {
    // Ortssuche nicht erreichbar -> Freitext genuegt
  }
  return { label, city: label, lat: null, lng: null };
}

export function useGeocoding() {
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const search = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const results = await fetchPlaces(query, controller.signal);
      setSuggestions(results);
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setSuggestions([]);
      }
    } finally {
      // Eine abgebrochene Suche darf die laufende nicht als fertig melden
      if (abortRef.current === controller) setLoading(false);
    }
  }, []);

  const reverseGeocode = useCallback(
    async (lat: number, lng: number): Promise<GeocodingResult> => {
      const params = new URLSearchParams({
        lat: lat.toString(),
        lon: lng.toString(),
        format: "json",
        "accept-language": "de",
      });

      const response = await fetch(`${NOMINATIM_URL}?${params}`);
      const data = await response.json();

      const address = data.address ?? {};
      const city =
        address.city || address.town || address.village || address.state || "";
      const parts = [
        address.road,
        address.house_number,
        city,
      ].filter(Boolean);

      return {
        label: parts.join(", ") || data.display_name || "",
        city,
        lat,
        lng,
      };
    },
    [],
  );

  const clearSuggestions = useCallback(() => {
    abortRef.current?.abort();
    setSuggestions([]);
  }, []);

  return { suggestions, loading, search, reverseGeocode, clearSuggestions };
}
