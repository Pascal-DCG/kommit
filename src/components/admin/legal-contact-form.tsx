import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLegalContact } from "@/hooks/use-legal-contact";

const EMPTY = { name: "", address: "", email: "" };

export function LegalContactForm() {
  const { contact, loading, failed, saveContact } = useLegalContact();
  const [values, setValues] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (contact) setValues(contact);
  }, [contact]);

  const change = (field: keyof typeof EMPTY, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setSaved(false);
  };

  const trimmed = {
    name: values.name.trim(),
    address: values.address.trim(),
    email: values.email.trim(),
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await saveContact(trimmed);
      setSaved(true);
    } catch {
      setError("Das hat nicht geklappt. Bitte versuche es nochmal.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-0">
      {/* Selten gebraucht: zugeklappt, damit die Eintraege oben bleiben */}
      <details>
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
          Verantwortlicher (Datenschutz und Impressum)
        </summary>
        <div className="px-4 pb-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Wird geladen...</p>
        ) : failed ? (
          // Kein leeres Formular: Speichern wuerde vorhandene Angaben ersetzen
          <p role="alert" className="text-sm text-destructive">
            Die Angaben konnten nicht geladen werden. Bitte lade die Seite neu.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Oeffentlich sichtbar in Datenschutzerklaerung und Impressum, auch
              ohne Login. Trage einen Personennamen nur mit Zustimmung ein.
            </p>
            <div className="space-y-2">
              <Label htmlFor="legal-name">Organisation oder Name</Label>
              <Input
                id="legal-name"
                value={values.name}
                onChange={(e) => change("name", e.target.value)}
                maxLength={200}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="legal-address">Anschrift</Label>
              <textarea
                id="legal-address"
                value={values.address}
                onChange={(e) => change("address", e.target.value)}
                placeholder={"Strasse und Hausnummer\nPLZ Ort"}
                rows={3}
                maxLength={500}
                required
                className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="legal-email">E-Mail</Label>
              <Input
                id="legal-email"
                type="email"
                value={values.email}
                onChange={(e) => change("email", e.target.value)}
                maxLength={200}
                required
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button
              type="submit"
              className="w-full"
              disabled={
                saving || !trimmed.name || !trimmed.address || !trimmed.email
              }
            >
              {saving ? "Speichert..." : saved ? "Gespeichert" : "Speichern"}
            </Button>
          </form>
        )}
        </div>
      </details>
    </Card>
  );
}
