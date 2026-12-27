import { useState } from "react";
import { Minus, Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FavoritePlace, ListingType } from "@/types";
import { formatLongDate, formatTime } from "@/lib/format";

interface RowProps {
  title: string;
  value: string;
  children?: React.ReactNode;
  onEdit?: () => void;
}

function Row({ title, value, children, onEdit }: RowProps) {
  return (
    <div className="relative flex min-h-[60px] items-center gap-3 border-b px-4 py-2">
      <span className="w-12 shrink-0 text-sm text-muted-foreground">
        {title}
      </span>
      <div className="min-w-0 flex-1 break-words">
        <p className="font-semibold">{value}</p>
        {children}
      </div>
      {onEdit && (
        // after:inset-0 macht die ganze Zeile antippbar
        <button
          type="button"
          aria-label={`${title} aendern`}
          onClick={onEdit}
          className="rounded-md text-sm text-muted-foreground after:absolute after:inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Aendern
        </button>
      )}
    </div>
  );
}

interface PlaceNoteProps {
  label: string;
  favorite: FavoritePlace | undefined;
  onSave: () => Promise<void>;
}

function PlaceNote({ label, favorite, onSave }: PlaceNoteProps) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  if (favorite) {
    return (
      <p className="text-sm text-muted-foreground">
        {favorite.name && favorite.name !== label
          ? `${favorite.name} · siehst nur du`
          : "Gespeicherter Ort"}
      </p>
    );
  }

  const save = async () => {
    setFailed(false);
    setSaving(true);
    try {
      await onSave();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={save}
        disabled={saving}
        aria-label={`${label} als Favorit speichern`}
        className="relative z-10 -ml-1 flex min-h-[36px] items-center gap-1.5 rounded-md px-1 text-sm text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        <Star className="h-4 w-4" />
        Ort merken
      </button>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Favorit konnte nicht gespeichert werden.
        </p>
      )}
    </>
  );
}

interface GuidedReviewProps {
  type: ListingType;
  origin: string;
  destination: string;
  departureAt: string;
  seats: number;
  notes: string;
  favorites: FavoritePlace[];
  loading: boolean;
  error: string;
  onEdit: (step: "origin" | "destination" | "time") => void;
  onSavePlace: (field: "origin" | "destination") => Promise<void>;
  onSeatsChange: (seats: number) => void;
  onNotesChange: (notes: string) => void;
  onSubmit: () => void;
}

export function GuidedReview({
  type,
  origin,
  destination,
  departureAt,
  seats,
  notes,
  favorites,
  loading,
  error,
  onEdit,
  onSavePlace,
  onSeatsChange,
  onNotesChange,
  onSubmit,
}: GuidedReviewProps) {
  const favoriteFor = (label: string) =>
    favorites.find((f) => f.label === label);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Das sehen alle angemeldeten Nutzer:
      </p>
      <div className="overflow-hidden rounded-2xl border bg-card">
        <Row title="Art" value={type === "angebot" ? "Angebot" : "Anfrage"} />
        <Row title="Von" value={origin} onEdit={() => onEdit("origin")}>
          <PlaceNote
            label={origin}
            favorite={favoriteFor(origin)}
            onSave={() => onSavePlace("origin")}
          />
        </Row>
        <Row
          title="Nach"
          value={destination}
          onEdit={() => onEdit("destination")}
        >
          <PlaceNote
            label={destination}
            favorite={favoriteFor(destination)}
            onSave={() => onSavePlace("destination")}
          />
        </Row>
        <Row
          title="Wann"
          value={`${formatTime(departureAt)} Uhr`}
          onEdit={() => onEdit("time")}
        >
          <p className="text-sm text-muted-foreground">
            {formatLongDate(departureAt)}
          </p>
        </Row>
        <div className="flex min-h-[60px] items-center gap-3 px-4 py-2">
          <span className="flex-1 text-sm text-muted-foreground">Plaetze</span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-11 w-11"
            aria-label="Weniger Plaetze"
            onClick={() => onSeatsChange(seats - 1)}
            disabled={seats <= 1}
          >
            <Minus />
          </Button>
          <span
            aria-live="polite"
            className="w-6 text-center text-lg font-semibold"
          >
            {seats}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-11 w-11"
            aria-label="Mehr Plaetze"
            onClick={() => onSeatsChange(seats + 1)}
            disabled={seats >= 10}
          >
            <Plus />
          </Button>
        </div>
      </div>

      <textarea
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        placeholder="Anmerkung (optional)"
        aria-label="Anmerkung (optional)"
        rows={1}
        className="block min-h-14 w-full rounded-2xl border border-input bg-card px-5 py-3.5 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button
        type="button"
        className="h-14 w-full rounded-2xl text-lg font-semibold text-foreground"
        onClick={onSubmit}
        disabled={loading}
      >
        {loading ? "Wird eingestellt..." : "Einstellen"}
      </Button>
    </div>
  );
}
