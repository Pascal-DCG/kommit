import { LegalContactInfo } from "@/components/common/legal-contact";
import { AppShell } from "@/components/layout/app-shell";

export default function DatenschutzPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6 py-4">
        <h1 className="text-2xl font-bold">Datenschutzerklaerung</h1>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">1. Verantwortlicher</h2>
          <LegalContactInfo />
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">2. Welche Daten wir erheben</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              <strong>Telefonnummer</strong> — fuer die Authentifizierung via
              Telegram OTP. Eingeloggte Nutzer koennen sie sehen, solange
              „Telefonnummer in Eintraegen anzeigen“ in deinen Einstellungen an
              ist. Schaltest du das aus, siehst in der App nur noch du sie.
            </li>
            <li>
              <strong>Schutz vor Missbrauch der Anmeldung</strong> — wenn du
              einen Code anforderst, zaehlen wir die Anfragen je Telefonnummer
              und je IP-Adresse. Beides speichern wir dafuer nur als Pruefwert
              (Hash), nicht im Klartext.
            </li>
            <li>
              <strong>Passkeys</strong> (freiwillig) — wenn du einen Passkey
              einrichtest, speichern wir einen oeffentlichen Schluessel, eine
              Bezeichnung (z.B. „iPhone“) sowie Zeitpunkt der Einrichtung und
              letzten Nutzung. Fingerabdruck, Gesicht und Geraete-PIN bleiben auf
              deinem Geraet.
            </li>
            <li>
              <strong>Vor- und Nachname</strong> — sichtbar fuer andere Nutzer
              in deinen Eintraegen.
            </li>
            <li>
              <strong>Standortdaten der Eintraege</strong> — Abfahrts- und
              Zielort (Koordinaten und Ortsname) sind fuer alle eingeloggten
              Nutzer sichtbar.
            </li>
            <li>
              <strong>Favoriten-Orte</strong> — Orte, die du selbst speicherst
              (Name, Ortsname, Koordinaten und gefundene Adresse). In der App nur fuer dich
              sichtbar und jederzeit in den Einstellungen loeschbar.
            </li>
            <li>
              <strong>Push-Subscription-Daten</strong> — Endpoint und Schluessel
              fuer Web-Push-Benachrichtigungen, gespeichert pro Geraet.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">3. Auftragsverarbeiter</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              <strong>Supabase Inc.</strong> — Datenbank und Authentifizierung
              (EU-Region Frankfurt). DPA liegt vor.
            </li>
            <li>
              <strong>Telegram</strong> — Zustellung des
              Verifizierungscodes (OTP) an dein Telegram-Konto.
            </li>
            <li>
              <strong>Vercel Inc. (USA)</strong> — Hosting der App. Beim Aufruf
              werden technisch notwendige Zugriffsdaten verarbeitet, darunter
              deine IP-Adresse.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">4. Externe Ortssuche und Karten</h2>
          <p className="text-sm text-muted-foreground">
            Damit Orte gefunden werden, fragt dein Browser diese Dienste direkt
            ab. Dabei wird technisch bedingt auch deine IP-Adresse uebertragen.
            Deinen Namen und deine Telefonnummer uebermitteln wir nicht.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              <strong>Photon (komoot)</strong> — erhaelt den Text, den du in ein
              Ortsfeld eingibst, schon waehrend du tippst.
            </li>
            <li>
              <strong>Nominatim (OpenStreetMap Foundation)</strong> — erhaelt
              deine GPS-Position, wenn du den Standort-Button antippst, um daraus
              eine Adresse zu bilden. Tippst du bei einem gespeicherten Ort auf
              „Adresse anzeigen“, erhaelt der Dienst dessen Koordinaten. Antwortet Photon nicht, erhaelt Nominatim
              ausserdem den eingegebenen Ort, wenn du „Mit OpenStreetMap suchen“
              antippst oder einen Eintrag bzw. Favoriten speicherst.
            </li>
          </ul>
          <p className="text-sm text-muted-foreground">
            Tippst du in einem Eintrag auf „Route“, oeffnet sich{" "}
            <strong>Apple Karten</strong> oder <strong>Google Maps</strong> mit
            dem Ort des Eintrags. Erst dann erhaelt der jeweilige Anbieter diesen
            Ort. Deinen Standort uebermittelt Kommit dabei nicht.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">5. Speicherdauer</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              Aktive Eintraege werden 24 Stunden nach Abfahrtszeit automatisch
              ins Archiv verschoben.
            </li>
            <li>Archivierte Eintraege werden nach 90 Tagen geloescht.</li>
            <li>
              Profildaten bleiben bis zur Kontolöschung gespeichert.
            </li>
            <li>
              Passkeys bleiben gespeichert, bis du sie in den Einstellungen oder
              dein Konto loeschst.
            </li>
            <li>
              Die Pruefwerte zum Schutz der Anmeldung und nicht abgeschlossene
              Anmeldungen loeschen wir spaetestens nach 24 Stunden.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">6. Deine Rechte</h2>
          <p className="text-sm text-muted-foreground">
            Du hast das Recht auf Auskunft, Berichtigung und Loeschung deiner
            Daten. Du kannst dein Konto jederzeit in den Einstellungen loeschen.
            Bei Fragen wende dich an den Verantwortlichen.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">7. Cookies</h2>
          <p className="text-sm text-muted-foreground">
            Kommit verwendet keine Tracking-Cookies. Es werden ausschliesslich
            technisch notwendige Daten im Local Storage gespeichert
            (Authentifizierungs-Token, Onboarding-Status, ob du den
            Passkey-Hinweis schon gesehen hast, deine ueblichen Abfahrtszeiten und deine
            letzten zwei Fahrten mit Start und Ziel als Vorschlaege).
            Abfahrtszeiten und letzte Fahrten bleiben auf deinem Geraet und
            werden beim Abmelden und beim Loeschen des Kontos entfernt.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
