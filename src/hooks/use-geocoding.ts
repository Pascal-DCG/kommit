import { useCallback, useRef, useState } from "react";

export interface GeocodingResult {
  label: string;
  city: string;
  /** null = Freitext, zu dem keine Koordinaten gefunden wurden */
  lat: number | null;
  lng: number | null;
  /** Gefundener Ort zu den Koordinaten; label kann eigener Text sein */
  address?: string;
}

const PHOTON_URL = "https://photon.komoot.io/api/";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org";
const TIMEOUT_MS = 4000;
/** Suedbaden: Treffer hier werden bevorzugt, andere bleiben moeglich */
const NOMINATIM_VIEWBOX = "7.3,48.4,8.4,47.5";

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
  if (!response.ok) {
    throw new Error(`Ortssuche antwortet mit Status ${response.status}`);
  }
  const data: { features: PhotonFeature[] } = await response.json();

  return data.features.map((feature) => {
    const p = feature.properties;
    const parts = [
      p.name,
      p.street && p.housenumber ? `${p.street} ${p.housenumber}` : p.street,
      p.city || p.town || p.village,
    ].filter(Boolean);

    const label = [...new Set(parts)].join(", ");
    return {
      label,
      address: label,
      city: p.city || p.town || p.village || p.state || "",
      lat: feature.geometry.coordinates[1],
      lng: feature.geometry.coordinates[0],
    };
  });
}

interface NominatimPlace {
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  address?: Record<string, string | undefined>;
}

/**
 * Ersatz, falls Photon nicht antwortet. Nominatim verbietet Suchen bei jedem
 * Tastendruck — nur nach einer bewussten Aktion aufrufen.
 */
async function fetchPlacesFallback(
  query: string,
  signal: AbortSignal,
): Promise<GeocodingResult[]> {
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "5",
    viewbox: NOMINATIM_VIEWBOX,
    "accept-language": "de",
  });

  const response = await fetch(`${NOMINATIM_URL}/search?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`Ortssuche antwortet mit Status ${response.status}`);
  }
  const places: NominatimPlace[] = await response.json();

  return places.map((p) => {
    const a = p.address ?? {};
    const city = a.city || a.town || a.village || "";
    const street = [a.road, a.house_number].filter(Boolean).join(" ");
    const parts = [p.name, street, city].filter(Boolean);
    const label = [...new Set(parts)].join(", ") || p.display_name || query;
    return {
      label,
      address: label,
      city: city || a.state || "",
      lat: Number(p.lat),
      lng: Number(p.lon),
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
    const [best] = await fetchPlaces(
      label,
      AbortSignal.timeout(TIMEOUT_MS),
    ).catch(() => fetchPlacesFallback(label, AbortSignal.timeout(TIMEOUT_MS)));
    if (best) return { ...best, label, city: best.city || label };
  } catch {
    // Ortssuche nicht erreichbar -> Freitext genuegt
  }
  return { label, city: label, lat: null, lng: null };
}

export function useGeocoding() {
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (query: string, find: typeof fetchPlaces) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setFailed(false);
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    // Eine ueberholte Suche darf den Stand der laufenden nicht veraendern
    const current = () => abortRef.current === controller;
    try {
      const results = await find(query, controller.signal);
      if (current()) setSuggestions(results);
    } catch {
      if (current()) {
        setSuggestions([]);
        setFailed(true);
      }
    } finally {
      clearTimeout(timer);
      if (current()) setLoading(false);
    }
  }, []);

  /** Vorschlaege beim Tippen */
  const search = useCallback(
    async (query: string) => {
      if (query.length < 2) setSuggestions([]);
      else await run(query, fetchPlaces);
    },
    [run],
  );

  /** Einzelne Suche per Knopf, wenn die Vorschlaege ausfallen */
  const searchFallback = useCallback(
    (query: string) => run(query, fetchPlacesFallback),
    [run],
  );

  const reverseGeocode = useCallback(
    async (lat: number, lng: number): Promise<GeocodingResult> => {
      const params = new URLSearchParams({
        lat: lat.toString(),
        lon: lng.toString(),
        format: "json",
        "accept-language": "de",
      });

      const response = await fetch(`${NOMINATIM_URL}/reverse?${params}`);
      const data = await response.json();

      const address = data.address ?? {};
      const city =
        address.city || address.town || address.village || address.state || "";
      const parts = [
        address.road,
        address.house_number,
        city,
      ].filter(Boolean);

      const label = parts.join(", ") || data.display_name || "";
      return {
        label,
        address: label,
        city,
        lat,
        lng,
      };
    },
    [],
  );

  const clearSuggestions = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setSuggestions([]);
    setLoading(false);
    setFailed(false);
  }, []);

  return {
    suggestions,
    loading,
    failed,
    search,
    searchFallback,
    reverseGeocode,
    clearSuggestions,
  };
}
