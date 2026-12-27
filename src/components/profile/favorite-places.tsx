import { useState } from "react";
import { Check, MapPin, MapPinOff, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CoordinateSearch } from "@/components/profile/coordinate-search";
import { useFavoritePlaces } from "@/hooks/use-favorite-places";
import { useGeocoding } from "@/hooks/use-geocoding";
import type { FavoritePlace } from "@/types";

interface CoordinatesToggleProps {
  known: boolean;
  open: boolean;
  onToggle: () => void;
}

function CoordinatesToggle({ known, open, onToggle }: CoordinatesToggleProps) {
  const Icon = known ? MapPin : MapPinOff;
  return (
    <button
      type="button"
      aria-expanded={open}
      className="flex min-h-10 w-full items-center gap-1 px-4 text-left text-xs text-muted-foreground"
      onClick={onToggle}
    >
      <Icon
        aria-hidden
        className={`h-3 w-3 shrink-0 ${known ? "text-success" : ""}`}
      />
      {known ? "Mit GPS-Koordinaten" : "Ohne GPS-Koordinaten"}
      <span className="ml-1 font-medium text-foreground underline underline-offset-4">
        {open ? "Abbrechen" : known ? "Aendern" : "Suchen"}
      </span>
    </button>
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
  const [searchingId, setSearchingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const run = async (action: () => Promise<void>) => {
    setError("");
    try {
      await action();
      setEditingId(null);
      setSearchingId(null);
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

  const startEditing = (f: FavoritePlace) => {
    setSearchingId(null);
    setEditingId(f.id);
    setName(f.name ?? "");
  };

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
            <form
              key={f.id}
              className="space-y-2 px-4 py-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => updateFavorite(f.id, { name: name.trim() || null }));
              }}
            >
              <p className="break-words text-sm">{f.label}</p>
              <label
                htmlFor="favorite-name"
                className="block text-xs text-muted-foreground"
              >
                Eigener Name
              </label>
              <div className="flex items-center gap-2">
                <Input
                  id="favorite-name"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && setEditingId(null)}
                  placeholder={`z.B. ${f.label}`}
                  maxLength={40}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Abbrechen"
                  onClick={() => setEditingId(null)}
                >
                  <X />
                </Button>
                <Button type="submit" size="icon" aria-label="Name speichern">
                  <Check />
                </Button>
              </div>
            </form>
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
                  aria-label={`${f.name ?? f.label} umbenennen`}
                  onClick={() => startEditing(f)}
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
              <CoordinatesToggle
                known={f.lat !== null && f.lng !== null}
                open={searchingId === f.id}
                onToggle={() =>
                  setSearchingId(searchingId === f.id ? null : f.id)
                }
              />
              {f.lat !== null && f.lng !== null && searchingId !== f.id && (
                <FoundAddress
                  favorite={f}
                  onLoad={() => loadAddress(f.id, f.lat!, f.lng!)}
                />
              )}
              {searchingId === f.id && (
                <CoordinateSearch
                  initialQuery={f.label}
                  onSelect={({ label, city, lat, lng }) =>
                    run(() =>
                      updateFavorite(f.id, { city, lat, lng, address: label }),
                    )
                  }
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
