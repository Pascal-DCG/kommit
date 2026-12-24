import { useState } from "react";
import { Car, Hand, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { GpsButton } from "@/components/location/gps-button";
import { PlaceField } from "@/components/location/place-field";
import { useAuthContext } from "@/hooks/use-auth-context";
import { useFavoritePlaces } from "@/hooks/use-favorite-places";
import { resolvePlace, type GeocodingResult } from "@/hooks/use-geocoding";
import type { ListingType } from "@/types";

export interface ListingFormData {
  type: ListingType;
  origin: GeocodingResult;
  destination: GeocodingResult;
  departureAt: string;
  seats: number;
  notes: string;
}

interface ListingFormProps {
  initialData?: Partial<ListingFormData>;
  onSubmit: (data: ListingFormData) => Promise<void>;
  submitLabel?: string;
}

export function ListingForm({
  initialData,
  onSubmit,
  submitLabel = "Einstellen",
}: ListingFormProps) {
  const { user } = useAuthContext();
  const { favorites, addFavorite, removeFavorite } = useFavoritePlaces(
    user?.id,
  );
  const [type, setType] = useState<ListingType>(
    initialData?.type ?? "angebot",
  );
  const [originText, setOriginText] = useState(
    initialData?.origin?.label ?? "",
  );
  const [origin, setOrigin] = useState<GeocodingResult | null>(
    initialData?.origin ?? null,
  );
  const [destText, setDestText] = useState(
    initialData?.destination?.label ?? "",
  );
  const [destination, setDestination] = useState<GeocodingResult | null>(
    initialData?.destination ?? null,
  );
  const [departureAt, setDepartureAt] = useState(
    initialData?.departureAt ?? "",
  );
  const [seats, setSeats] = useState(initialData?.seats ?? 3);
  const [notes, setNotes] = useState(initialData?.notes ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canSubmit =
    !loading && !!originText.trim() && !!destText.trim() && !!departureAt;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setError("");
    setLoading(true);
    try {
      const [from, to] = await Promise.all([
        origin ?? resolvePlace(originText),
        destination ?? resolvePlace(destText),
      ]);
      await onSubmit({
        type,
        origin: from,
        destination: to,
        departureAt,
        seats,
        notes,
      });
    } catch (err) {
      setError((err as Error).message || "Etwas ist schiefgelaufen.");
    } finally {
      setLoading(false);
    }
  };

  const changeOrigin = (text: string, place: GeocodingResult | null) => {
    setOriginText(text);
    setOrigin(place);
  };

  const changeDestination = (text: string, place: GeocodingResult | null) => {
    setDestText(text);
    setDestination(place);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex gap-2 rounded-2xl bg-muted p-1">
        <button
          type="button"
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
            type === "angebot"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setType("angebot")}
        >
          <Car className="h-4 w-4" />
          Ich biete an
        </button>
        <button
          type="button"
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
            type === "anfrage"
              ? "bg-secondary text-secondary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setType("anfrage")}
        >
          <Hand className="h-4 w-4" />
          Ich suche
        </button>
      </div>

      <PlaceField
        id="origin"
        label="Von wo?"
        placeholder="Ort eingeben..."
        text={originText}
        place={origin}
        onChange={changeOrigin}
        favorites={favorites}
        onAddFavorite={addFavorite}
        onRemoveFavorite={removeFavorite}
        action={<GpsButton onResult={(r) => changeOrigin(r.label, r)} />}
      />

      <PlaceField
        id="destination"
        label="Wohin?"
        placeholder="Zielort eingeben..."
        text={destText}
        place={destination}
        onChange={changeDestination}
        favorites={favorites}
        onAddFavorite={addFavorite}
        onRemoveFavorite={removeFavorite}
      />

      <div className="space-y-2">
        <Label htmlFor="departure">Wann?</Label>
        <Input
          id="departure"
          type="datetime-local"
          value={departureAt}
          onChange={(e) => setDepartureAt(e.target.value)}
          min={new Date().toISOString().slice(0, 16)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label>Plaetze</Label>
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setSeats(Math.max(1, seats - 1))}
            disabled={seats <= 1}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-8 text-center text-xl font-semibold">{seats}</span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setSeats(Math.min(10, seats + 1))}
            disabled={seats >= 10}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Anmerkung (optional)</Label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="z.B. Treffpunkt am Bahnhof..."
          rows={2}
          className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={!canSubmit}
      >
        {loading ? "Wird eingestellt..." : submitLabel}
      </Button>
    </form>
  );
}
