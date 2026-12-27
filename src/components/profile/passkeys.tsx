import { useState } from "react";
import { Fingerprint, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { usePasskeys } from "@/hooks/use-passkeys";
import { formatLongDate } from "@/lib/format";
import { passkeyErrorMessage } from "@/lib/passkey";

const MAX_NAME_LENGTH = 120; // Grenze von Supabase

interface PasskeyNameFormProps {
  initialName: string;
  busy: boolean;
  onSave: (name: string) => void;
  onCancel: () => void;
}

function PasskeyNameForm({
  initialName,
  busy,
  onSave,
  onCancel,
}: PasskeyNameFormProps) {
  const [name, setName] = useState(initialName);

  return (
    <form
      className="space-y-3 px-4 py-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(name.trim());
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <div className="space-y-1">
        <label htmlFor="passkey-name" className="text-xs text-muted-foreground">
          Name des Passkeys
        </label>
        <Input
          id="passkey-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
        />
      </div>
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
          disabled={busy || !name.trim()}
        >
          Speichern
        </Button>
      </div>
    </form>
  );
}

export function Passkeys() {
  const { passkeys, loading, failed, add, rename, remove } = usePasskeys();
  // Hoechstens ein Eintrag ist zum Umbenennen oder Loeschen geoeffnet
  const [open, setOpen] = useState<{
    id: string;
    mode: "rename" | "delete";
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action: () => Promise<void>) => {
    setError("");
    setBusy(true);
    try {
      await action();
      setOpen(null);
    } catch (err) {
      setError(passkeyErrorMessage(err, "register"));
    } finally {
      setBusy(false);
    }
  };

  const show = (id: string, mode: "rename" | "delete") => {
    setError("");
    setOpen({ id, mode });
  };

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium">Passkeys</h2>
      <Card className="divide-y p-0">
        {!loading && passkeys.length === 0 && (
          <p className="px-4 py-3 text-sm text-muted-foreground">
            {failed
              ? "Deine Passkeys konnten nicht geladen werden."
              : "Melde dich kuenftig ohne Code an, z.B. per Fingerabdruck oder Gesicht."}
          </p>
        )}
        {passkeys.map((p) => {
          const name = p.friendly_name || "Passkey";
          const mode = open?.id === p.id ? open.mode : null;

          if (mode === "rename") {
            return (
              <PasskeyNameForm
                key={p.id}
                initialName={name}
                busy={busy}
                onSave={(next) => run(() => rename(p.id, next))}
                onCancel={() => setOpen(null)}
              />
            );
          }

          return (
            <div key={p.id} className="py-2">
              <div className="flex items-center gap-1 pl-4 pr-2">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate">{name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    Eingerichtet: {formatLongDate(p.created_at)}
                  </p>
                </div>
                {!mode && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${name} umbenennen`}
                      onClick={() => show(p.id, "rename")}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${name} loeschen`}
                      onClick={() => show(p.id, "delete")}
                    >
                      <Trash2 />
                    </Button>
                  </>
                )}
              </div>
              {mode === "delete" && (
                <div className="space-y-2 px-4 py-2">
                  <p className="text-xs text-muted-foreground">
                    Auf deinem Geraet bleibt der Eintrag gespeichert. Entferne
                    ihn dort auch in der Passwortverwaltung.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="h-11 flex-1"
                      onClick={() => setOpen(null)}
                    >
                      Abbrechen
                    </Button>
                    <Button
                      variant="destructive"
                      className="h-11 flex-1"
                      disabled={busy}
                      onClick={() => run(() => remove(p.id))}
                    >
                      Wirklich loeschen
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        <button
          type="button"
          className="flex w-full items-center gap-3 px-4 py-3 text-sm hover:bg-muted/50 disabled:opacity-50"
          disabled={busy}
          onClick={() => run(add)}
        >
          <Fingerprint aria-hidden className="h-4 w-4 text-primary" />
          Passkey hinzufuegen
        </button>
      </Card>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
