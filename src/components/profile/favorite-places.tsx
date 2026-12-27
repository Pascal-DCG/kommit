import { useState } from "react";
import { MapPin, MapPinOff, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FavoriteEditor } from "@/components/profile/favorite-editor";
import { useFavoritePlaces } from "@/hooks/use-favorite-places";
import { useGeocoding } from "@/hooks/use-geocoding";
import type { FavoritePlace } from "@/types";

function CoordinatesStatus({ known }: { known: boolean }) {
  const Icon = known ? MapPin : MapPinOff;
  return (
    <p className="flex items-center gap-1 px-4 py-1 text-xs text-muted-foreground">
      <Icon
        aria-hidden
        className={`h-3 w-3 shrink-0 ${known ? "text-success" : ""}`}
      />
      {known ? "Mit GPS-Koordinaten" : "Ohne GPS-Koordinaten"}
    </p>
  );
}

interface FoundAddressProps {
  favorite: FavoritePlace;
  onLoad: () => Promise<void>;
}

/** Zeigt, zu welchem Ort die gespeicherten Koordinaten gehoeren */
function FoundAddress({ favorite, onLoad }: FoundAddressProps) {
  const [loading, setLoading] = useState(false);

  if (favorite.address) {
    // Gleicher Text wie der Ort selbst: nicht doppelt anzeigen
    if (favorite.address === favorite.label) return null;
    return (
      <p className="break-words pb-2 pl-8 pr-4 text-xs text-muted-foreground">
        {favorite.address}
      </p>
    );
  }

  return (
    <button
      type="button"
      disabled={loading}
      className="flex min-h-10 items-center pl-8 pr-4 text-xs font-medium underline underline-offset-4 disabled:opacity-50"
      onClick={async () => {
        setLoading(true);
        await onLoad();
        setLoading(false);
      }}
    >
      {loading ? "Adresse wird gesucht..." : "Adresse anzeigen"}
    </button>
  );
}

export function FavoritePlaces({ userId }: { userId: string }) {
  const { favorites, updateFavorite, removeFavorite } =
    useFavoritePlaces(userId);
  const { reverseGeocode } = useGeocoding();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const run = async (action: () => Promise<void>) => {
    setError("");
    try {
      await action();
    } catch {
      setError("Das hat nicht geklappt. Bitte versuche es nochmal.");
    }
  };

  // Vor 00010 gespeicherte Orte kennen nur Koordinaten, keine Adresse
  const loadAddress = (id: string, lat: number, lng: number) =>
    run(async () => {
      const { label } = await reverseGeocode(lat, lng);
      if (!label) throw new Error("Keine Adresse gefunden");
      await updateFavorite(id, { address: `nahe ${label}` });
    });

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium">Meine Orte</h2>
      <Card className="divide-y p-0">
        {favorites.length === 0 && (
          <p className="px-4 py-3 text-sm text-muted-foreground">
            Tippe beim Einstellen auf den Stern, um einen Ort zu speichern.
          </p>
        )}
        {favorites.map((f) =>
          editingId === f.id ? (
            <FavoriteEditor
              key={f.id}
              favorite={f}
              otherLabels={favorites
                .filter((other) => other.id !== f.id)
                .map((other) => other.label)}
              onSave={async (updates) => {
                await updateFavorite(f.id, updates);
                setEditingId(null);
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <div key={f.id} className="py-2">
              <div className="flex items-center gap-1 pl-4 pr-2">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate">{f.name ?? f.label}</p>
                  {f.name && (
                    <p className="truncate text-xs text-muted-foreground">
                      {f.label}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${f.name ?? f.label} bearbeiten`}
                  onClick={() => {
                    setError("");
                    setEditingId(f.id);
                  }}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${f.name ?? f.label} loeschen`}
                  onClick={() => run(() => removeFavorite(f.id))}
                >
                  <Trash2 />
                </Button>
              </div>
              <CoordinatesStatus known={f.lat !== null && f.lng !== null} />
              {f.lat !== null && f.lng !== null && (
                <FoundAddress
                  favorite={f}
                  onLoad={() => loadAddress(f.id, f.lat!, f.lng!)}
                />
              )}
            </div>
          ),
        )}
      </Card>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">
        Nur du siehst diese Liste und die Namen. In deinen Eintraegen steht der
        echte Ort.
      </p>
    </section>
  );
}
