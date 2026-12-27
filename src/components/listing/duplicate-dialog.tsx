import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { formatDate, formatTime } from "@/lib/format";
import type { Listing } from "@/types";

export type DuplicateChoice = "view" | "create" | "cancel";

interface DuplicateDialogProps {
  /** Bereits vorhandener Eintrag; null = Dialog geschlossen */
  existing: Listing | null;
  onChoice: (choice: DuplicateChoice) => void;
}

export function DuplicateDialog({ existing, onChoice }: DuplicateDialogProps) {
  if (!existing) return null;
  const isOffer = existing.type === "angebot";

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onChoice("cancel")}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-3xl bg-card p-6 shadow-xl">
          <Dialog.Title className="text-lg font-bold">
            {isOffer
              ? "Du hast um diese Zeit schon ein Angebot"
              : "Du hast um diese Zeit schon eine Anfrage"}
          </Dialog.Title>
          <Dialog.Description asChild>
            <div className="rounded-2xl bg-muted p-4 text-sm">
              <p className="font-medium">
                {existing.origin_label} → {existing.destination_label}
              </p>
              <p className="mt-1 text-muted-foreground">
                {formatDate(existing.departure_at)},{" "}
                {formatTime(existing.departure_at)} Uhr
              </p>
            </div>
          </Dialog.Description>
          <div className="space-y-2">
            <Button
              size="lg"
              className="w-full"
              onClick={() => onChoice("view")}
            >
              Vorhandenen Eintrag ansehen
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => onChoice("create")}
            >
              Trotzdem einstellen
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="w-full"
              onClick={() => onChoice("cancel")}
            >
              Abbrechen
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
