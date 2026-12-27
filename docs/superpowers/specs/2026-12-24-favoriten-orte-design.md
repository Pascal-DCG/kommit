# Favoriten-Orte

**Ziel:** Oft genutzte Orte einmal speichern und beim Einstellen mit einem Tipp uebernehmen.

**Verhalten**
- Favoriten stehen als wischbare Zeile direkt unter „Von wo?“ und „Wohin?“. Ein Tipp fuellt das Feld.
- Stern im Feld speichert bzw. entfernt den Ort. Kein Dialog.
- Koordinaten werden mitgespeichert: exakt bei GPS oder Vorschlag, sonst per Ortssuche. Ohne Treffer bleiben sie leer.
- Einstellungen → „Meine Orte“: umbenennen, loeschen. Der Name ist privat; im Eintrag steht der echte Ort.
- Ohne Favoriten ist keine Zeile sichtbar.

**Ansaetze:** Gewaehlt wurde die Speicherung im Konto (Tabelle `favorite_places`, RLS nur Besitzer). Nur auf dem Geraet waere einfacher, geht aber bei Handywechsel oder geloeschten Browserdaten verloren.

**Nicht enthalten:** Sortieren, Teilen, automatische Vorschlaege aus alten Fahrten.
