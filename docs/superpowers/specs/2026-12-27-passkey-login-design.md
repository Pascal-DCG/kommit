# Passkey-Login

**Ziel:** Anmelden per Fingerabdruck, Gesicht oder Geraete-PIN statt jedes Mal per Telegram-Code. Schneller und weniger abhaengig von Telegram.

**Verhalten**
- Telegram bleibt fuer die Registrierung und als Ersatz, wenn das Geraet weg ist.
- Login-Seite: „Mit Passkey anmelden“ unter „Code anfordern“. Ein Tipp, keine Nummer.
- Nach einem Telegram-Login einmalig der Hinweis „Naechstes Mal ohne Code?“ auf der Startseite. „Nicht jetzt“ blendet ihn auf diesem Geraet dauerhaft aus.
- Einstellungen → „Passkeys“: hinzufuegen, umbenennen, loeschen (mit Rueckfrage).
- Abbruch oder Fehler: verstaendliche Meldung, der Telegram-Weg bleibt offen.
- Passkey-Bedienelemente erscheinen nur auf `kommit.dcg-lh.org`, nur bei Browser-Unterstuetzung und nie im Demo-Modus.

**Ansaetze**
- **Gewaehlt: Passkeys von Supabase Auth.** Keine eigene Tabelle, keine eigene Kryptografie. Nachteil: noch Beta.
- Eigene Edge Functions: unabhaengig von der Beta, aber wir muessten sicherheitskritischen Code selbst pflegen.
- Externer Anbieter: weiterer Auftragsverarbeiter und zweites Nutzerkonto, ohne Mehrwert.

**Feste Werte (Supabase-Dashboard)**
- Relying Party ID `kommit.dcg-lh.org`, Origin `https://kommit.dcg-lh.org`, Anzeigename `kommit`.
- Die ID nicht mehr aendern: Alle vorhandenen Passkeys wuerden ungueltig.

**Datenschutz**
- Biometrische Daten verlassen das Geraet nicht. Supabase speichert je Passkey oeffentlichen Schluessel, Bezeichnung und Zeitpunkte.
- Auf dem Geraet heisst der Eintrag „Kommit-Konto“, ohne Namen und Telefonnummer.
- Die Bezeichnung in den Einstellungen ist nur der Geraetetyp, z.B. „iPhone“.
- Die Datenschutzerklaerung wird ergaenzt.
- Mit dem Konto loescht die Datenbank auch die Passkeys (`ON DELETE CASCADE` auf `auth.webauthn_credentials`, am 27.12.2026 im Projekt geprueft).

**Offen (erst live pruefbar)**
- Hoechstzahl an Passkeys je Konto.
- Verhalten auf aelteren iPhones und in der installierten App.

**Nicht enthalten:** Registrierung ohne Telegram, Passkey als zweiter Faktor, automatische Vorschlaege im Nummernfeld, Passkeys auf Vercel-Vorschauseiten.
