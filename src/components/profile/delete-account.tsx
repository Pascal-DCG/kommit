import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";

interface DeleteAccountProps {
  onDelete: () => Promise<void>;
}

export function DeleteAccount({ onDelete }: DeleteAccountProps) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleOpenChange = (next: boolean) => {
    if (deleting) return;
    setError("");
    setOpen(next);
  };

  const handleDelete = async () => {
    setError("");
    setDeleting(true);
    try {
      await onDelete();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="mx-auto flex h-10 items-center px-4 text-sm text-muted-foreground underline underline-offset-4"
        >
          Konto loeschen
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          role="alertdialog"
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-3xl bg-card p-6 shadow-xl"
        >
          <Dialog.Title className="text-lg font-bold">
            Konto wirklich loeschen?
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            Dein Profil, alle deine Eintraege und deine gespeicherten Orte
            werden endgueltig geloescht. Das laesst sich nicht rueckgaengig
            machen.
          </Dialog.Description>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="space-y-2">
            {/* Abbrechen steht zuerst und hat dadurch beim Oeffnen den Fokus */}
            <Dialog.Close asChild>
              <Button
                variant="outline"
                size="lg"
                className="w-full"
                disabled={deleting}
              >
                Abbrechen
              </Button>
            </Dialog.Close>
            <Button
              variant="destructive"
              size="lg"
              className="w-full"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Wird geloescht..." : "Endgueltig loeschen"}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
