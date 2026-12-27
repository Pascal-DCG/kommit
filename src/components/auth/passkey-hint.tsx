import { useState } from "react";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  isPasskeyAvailable,
  passkeyErrorMessage,
  registerPasskey,
} from "@/lib/passkey";
import { finishPasskeyHint, isPasskeyHintOpen } from "@/lib/passkey-hint";

/** Bietet nach dem Telegram-Login einmalig an, einen Passkey einzurichten */
export function PasskeyHint() {
  const [open, setOpen] = useState(
    () => isPasskeyAvailable() && isPasskeyHintOpen(),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const finish = () => {
    finishPasskeyHint();
    setOpen(false);
  };

  const handleRegister = async () => {
    setError("");
    setBusy(true);
    try {
      await registerPasskey();
      finish();
    } catch (err) {
      setError(passkeyErrorMessage(err, "register"));
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <Fingerprint
          aria-hidden
          className="mt-0.5 h-5 w-5 shrink-0 text-primary"
        />
        <div className="space-y-1">
          <h2 className="text-sm font-medium">Naechstes Mal ohne Code?</h2>
          <p className="text-sm text-muted-foreground">
            Melde dich per Fingerabdruck, Gesicht oder Geraete-PIN an.
          </p>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="h-11 flex-1"
          disabled={busy}
          onClick={finish}
        >
          Nicht jetzt
        </Button>
        <Button className="h-11 flex-1" disabled={busy} onClick={handleRegister}>
          {busy ? "Einen Moment..." : "Einrichten"}
        </Button>
      </div>
    </Card>
  );
}
