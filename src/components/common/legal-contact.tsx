import { useLegalContact } from "@/hooks/use-legal-contact";

/** Name, Anschrift und E-Mail des Verantwortlichen */
export function LegalContactInfo() {
  const { contact, loading, failed } = useLegalContact();

  if (!contact) {
    return (
      <p className="text-sm text-muted-foreground">
        {loading
          ? "Wird geladen..."
          : failed
            ? "Die Angaben konnten nicht geladen werden. Bitte versuche es spaeter nochmal."
            : "Noch nicht hinterlegt."}
      </p>
    );
  }

  return (
    <div className="space-y-2 break-words text-sm text-muted-foreground">
      <p className="whitespace-pre-line">
        {contact.name}
        {"\n"}
        {contact.address}
      </p>
      <p>
        E-Mail:{" "}
        <a
          href={`mailto:${contact.email}`}
          className="underline underline-offset-4"
        >
          {contact.email}
        </a>
      </p>
    </div>
  );
}
