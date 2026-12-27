import { useState } from "react";
import { Check, MapPin, MapPinOff, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useFavoritePlaces } from "@/hooks/use-favorite-places";
import type { FavoritePlace } from "@/types";

function CoordinatesHint({ known }: { known: boolean }) {
  const Icon = known ? MapPin : MapPinOff;
  return (
    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
      <Icon
        aria-hidden
        className={`h-3 w-3 shrink-0 ${known ? "text-success" : ""}`}
      />
      {known ? "Mit GPS-Koordinaten" : "Ohne GPS-Koordinaten"}
    </p>
  );
}

export function FavoritePlaces({ userId }: { userId: string }) {
  const { favorites, renameFavorite, removeFavorite } =
    useFavoritePlaces(userId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const run = async (action: () => Promise<void>) => {
    setError("");
    try {
      await action();
      setEditingId(null);
    } catch {
      setError("Das hat nicht geklappt. Bitte versuche es nochmal.");
    }
  };

  const startEditing = (f: FavoritePlace) => {
    setEditingId(f.id);
    setName(f.name ?? "");
  };

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium">Meine Orte</h2>
      <Card className="divide-y p-0">
        {favorites.length === 0 && (
          <p className="px-4 py-3 text-sm text-muted-foreground">
            Tippe beim Einstellen auf den Stern im Ortsfeld, um einen Ort zu
            speichern.
          </p>
        )}
        {favorites.map((f) =>
          editingId === f.id ? (
            <form
              key={f.id}
              className="flex items-center gap-2 px-4 py-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => renameFavorite(f.id, name));
              }}
            >
              <Input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="z.B. Zuhause"
                maxLength={40}
                aria-label={`Name fuer ${f.label}`}
              />
              <Button type="submit" size="icon" aria-label="Name speichern">
                <Check />
              </Button>
            </form>
          ) : (
            <div key={f.id} className="flex items-center gap-1 py-2 pl-4 pr-2">
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate">{f.name ?? f.label}</p>
                {f.name && (
                  <p className="truncate text-xs text-muted-foreground">
                    {f.label}
                  </p>
                )}
                <CoordinatesHint known={f.lat !== null && f.lng !== null} />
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
