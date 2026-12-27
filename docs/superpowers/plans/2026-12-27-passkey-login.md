# Passkey-Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nutzer melden sich auf `kommit.dcg-lh.org` mit einem Passkey an; Telegram bleibt als Registrierung und Ersatz.

**Architecture:** Supabase Auth erzeugt und prueft Passkeys. `src/lib/passkey.ts` kapselt Verfuegbarkeit, Registrierung und Fehlertexte; ein Hook verwaltet die Liste. Beim Login loest Supabase `SIGNED_IN` aus, danach laeuft der vorhandene Ablauf in `use-auth.ts`.

**Tech Stack:** React 19, Vite 6, `@supabase/supabase-js` ^2.121.0, `@simplewebauthn/browser` ^14.2.0, `vitest` ^4.1.12

**Spec:** `docs/superpowers/specs/2026-12-27-passkey-login-design.md`

## Global Constraints

- Passkey-Domain exakt `kommit.dcg-lh.org`; auf anderen Hosts und im Demo-Modus keine Passkey-Bedienelemente.
- Name auf dem Geraet exakt `Kommit-Konto`; niemals Name, E-Mail-Alias oder Telefonnummer.
- Der Telegram-Ablauf bleibt unveraendert.
- Texte in Du-Form und ASCII-Umlauten; `src/components/ui/` nicht aendern.
- `pnpm type-check` prueft wegen `"files": []` in `tsconfig.json` nichts. Massgeblich ist `npx tsc --noEmit -p tsconfig.app.json`: vorher 11 Fehler, nachher dieselben 11 und kein neuer. Diese Altfehler hier nicht beheben.
- `supabase/config.toml` nicht aendern: Passkeys sind im Dashboard eingestellt, eine Aenderung wuerde nur das Function-Deployment ausloesen.

## Review Focus

1. Nutzer bricht den Passkey-Dialog ab: Meldung, Knopf wieder bedienbar, Telegram geht weiter (Tasks 1, 2).
2. Geraet hat schon einen Passkey fuer das Konto: klare Meldung statt technischem Fehler (Tasks 1, 3).
3. Passkey in Kommit geloescht, auf dem Geraet noch da: Login zeigt Fehler und verweist auf den Code (Task 2).
4. Vorschauseite oder localhost: keine Passkey-Bedienelemente (Tasks 1, 2).
5. Hinweis weggetippt, spaeter erneuter Telegram-Login: Hinweis kommt nicht wieder (Task 4).

## Voraussetzung

- [ ] Im Supabase-Dashboard ist „Save changes“ gedrueckt; nach dem Neuladen sind Schalter und alle drei Felder noch gesetzt.

---

### Task 1: Passkey-Bibliothek

**Files:**
- Create: `src/lib/passkey.ts`, `src/lib/passkey.test.ts`
- Modify: `package.json`, `pnpm-lock.yaml`, `.github/workflows/ci.yml`

**Interfaces (Produces):**
- `PASSKEY_DOMAIN = "kommit.dcg-lh.org"`
- `isPasskeyAvailable(): boolean`
- `type PasskeyAction = "login" | "register"`
- `passkeyErrorMessage(error: unknown, action: PasskeyAction): string`
- `deviceLabel(userAgent: string): string`
- `registerPasskey(): Promise<void>`, wirft den Originalfehler

- [ ] **Step 1: Pakete und Testlauf einrichten.** `pnpm add @supabase/supabase-js@^2.121.0 @simplewebauthn/browser@^14.2.0`, `pnpm add -D vitest@^4.1.12`, Script `"test": "vitest run"`, in der CI `- run: pnpm test` nach `pnpm lint`.

- [ ] **Step 2: Tests schreiben.** `@/lib/supabase`, `@/lib/demo` und `@simplewebauthn/browser` mit `vi.mock` ersetzen, `window` mit `vi.stubGlobal`.

| Test | Erwartung |
|---|---|
| `isPasskeyAvailable` auf `kommit.dcg-lh.org`, unterstuetzt, keine Demo | `true` |
| … auf `kommit-git-x.vercel.app` / `localhost` / in der Demo / ohne WebAuthn | jeweils `false` |
| `deviceLabel` mit User-Agent von iPhone, iPad, Android, Macintosh, Windows, `""` | `iPhone`, `iPad`, `Android-Geraet`, `Mac`, `Windows-PC`, `Mein Geraet` |
| `registerPasskey`: `optionsJSON.user` | `name` und `displayName` = `Kommit-Konto`, `id` unveraendert |
| `registerPasskey`: nach der Pruefung | `passkey.update({ passkeyId, friendlyName: deviceLabel(navigator.userAgent) })` |
| `registerPasskey`: nur `update` scheitert | loest trotzdem auf |
| `registerPasskey`: `startRegistration` oder `verifyRegistration` liefert `error` | wirft genau diesen Fehler |

`passkeyErrorMessage` (Erkennung ueber `error.code`, `error.name` und `error.cause.name`):

| Fehler | `login` | `register` |
|---|---|---|
| `NotAllowedError`, `ERROR_CEREMONY_ABORTED` | „Anmeldung abgebrochen. Versuche es nochmal oder fordere einen Code an.“ | „Abgebrochen. Es wurde kein Passkey gespeichert.“ |
| `webauthn_challenge_expired` | „Das hat zu lange gedauert. Bitte versuche es nochmal.“ | gleich |
| `webauthn_credential_exists`, `ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED` | Standardtext | „Auf diesem Geraet gibt es schon einen Passkey fuer dein Konto.“ |
| `too_many_passkeys` | Standardtext | „Du hast schon die Hoechstzahl an Passkeys. Loesche zuerst einen alten.“ |
| `passkey_disabled` | „Passkeys sind gerade nicht verfuegbar. Bitte fordere einen Code an.“ | „Passkeys sind gerade nicht verfuegbar.“ |
| alles andere (Standardtext) | „Das hat nicht geklappt. Versuche es nochmal oder fordere einen Code an.“ | „Das hat nicht geklappt. Bitte versuche es nochmal.“ |

- [ ] **Step 3:** `pnpm test` → FAIL, `src/lib/passkey.ts` fehlt.

- [ ] **Step 4: `src/lib/passkey.ts` implementieren.** Ablauf: `supabase.auth.passkey.startRegistration()` → `startRegistration({ optionsJSON })` aus `@simplewebauthn/browser` → `verifyRegistration({ challengeId, credential })` → `update`. Nicht `supabase.auth.registerPasskey()` nehmen, dort laesst sich der Kontoname nicht ersetzen. Die JSON-Typen beider Pakete weichen nur in den Typen ab; an den zwei Uebergaben casten.

- [ ] **Step 5:** `pnpm test` → PASS. `pnpm lint` → 0 Fehler. `npx tsc --noEmit -p tsconfig.app.json | grep -c '^src'` → `11`. `pnpm build` → Erfolg.

- [ ] **Step 6:** Commit `feat: Grundlage fuer Passkeys`

### Task 2: Anmelden mit Passkey

**Files:**
- Modify: `src/hooks/use-auth.ts`, `src/pages/login.tsx`, `src/components/auth/login-form.tsx`

**Interfaces:**
- Consumes: `isPasskeyAvailable`, `passkeyErrorMessage`
- Produces: `useAuth().signInWithPasskey(): Promise<void>`, wirft `Error` mit fertigem Text; `LoginForm`-Prop `onPasskeyLogin: () => Promise<void>`

- [ ] **Step 1: Browser-Pruefskript schreiben** (Scratchpad, nicht einchecken). Playwright liefert `dist/` per `page.route` unter `https://kommit.dcg-lh.org` aus und beantwortet die Supabase-Aufrufe selbst (`serviceWorkers: "block"`). Passkey-Geraet per CDP: `WebAuthn.addVirtualAuthenticator` mit `ctap2`, `internal`, `hasResidentKey`, `hasUserVerification`, `isUserVerified`. Erwartungen:
  - Login mit vorhandenem Passkey landet auf `/`.
  - Abbruch (`isUserVerified: false`) zeigt eine Meldung; Knopf und „Code anfordern“ sind bedienbar.
  - Antwort 400 auf `/passkeys/authentication/verify` zeigt den Standardtext.
  - Unter `https://vorschau.vercel.app` fehlt der Knopf.

- [ ] **Step 2:** Bauen und Skript ausfuehren → FAIL, Knopf fehlt.

- [ ] **Step 3: Implementieren.** `signInWithPasskey` ruft `supabase.auth.signInWithPasskey()` auf. Kein eigenes `setSession`, Supabase speichert die Session selbst. Im Schritt `phone` unter dem Formular eine Trennlinie „oder“ und ein `Button variant="outline"` „Mit Passkey anmelden“ (Icon `Fingerprint`), waehrenddessen „Einen Moment...“. Beide Wege teilen sich `loading` und `error`.

- [ ] **Step 4:** Skript → PASS. Pruefungen aus Task 1, Step 5 → unveraendert gut.

- [ ] **Step 5:** Commit `feat: Mit Passkey anmelden`

### Task 3: Passkeys in den Einstellungen und Datenschutz

**Files:**
- Create: `src/hooks/use-passkeys.ts`, `src/components/profile/passkeys.tsx`
- Modify: `src/components/profile/settings-view.tsx`, `src/pages/datenschutz.tsx`

**Interfaces:**
- Consumes: `isPasskeyAvailable`, `registerPasskey`, `passkeyErrorMessage`
- Produces: `usePasskeys(): { passkeys: PasskeyListItem[]; loading: boolean; add(): Promise<void>; rename(id: string, name: string): Promise<void>; remove(id: string): Promise<void> }`; `<Passkeys />` ohne Props

- [ ] **Step 1: Pruefskript erweitern.**
  - „Passkey hinzufuegen“ legt einen an; er erscheint mit Geraetetyp und Datum.
  - Der Eintrag im virtuellen Geraet (`WebAuthn.getCredentials`) hat `userName` `Kommit-Konto`.
  - Erneut hinzufuegen mit `excludeCredentials` zeigt „Auf diesem Geraet gibt es schon einen Passkey fuer dein Konto.“
  - Umbenennen speichert; leerer Name laesst sich nicht speichern.
  - Loeschen braucht einen zweiten Tipp auf „Wirklich loeschen“.
  - In der Demo fehlt der Bereich.

- [ ] **Step 2:** Skript → FAIL, Bereich fehlt.

- [ ] **Step 3: Implementieren.** Aufbau wie `favorite-places.tsx`, direkt vor „Meine Orte“, Eingabe `maxLength={120}`, Name vor dem Speichern trimmen. Leere Liste: „Melde dich kuenftig ohne Code an, z.B. per Fingerabdruck oder Gesicht.“ Hinweis darunter: „Geloeschte Passkeys bleiben auf deinem Geraet gespeichert. Entferne sie dort auch in der Passwortverwaltung.“

- [ ] **Step 4: Datenschutzerklaerung ergaenzen.**
  - Abschnitt 2: „**Passkeys** (freiwillig) — wenn du einen Passkey einrichtest, speichern wir einen oeffentlichen Schluessel, eine Bezeichnung (z.B. „iPhone“) sowie Zeitpunkt der Einrichtung und letzten Nutzung. Fingerabdruck, Gesicht und Geraete-PIN bleiben auf deinem Geraet.“
  - Abschnitt 5: „Passkeys bleiben gespeichert, bis du sie in den Einstellungen oder dein Konto loeschst.“ Erst veroeffentlichen, wenn die Kontoloeschung in Task 5 bestaetigt ist.

- [ ] **Step 5:** Skript → PASS. Pruefungen aus Task 1, Step 5.

- [ ] **Step 6:** Commit `feat: Passkeys in den Einstellungen verwalten`

### Task 4: Hinweis nach Telegram-Login

**Files:**
- Create: `src/lib/passkey-hint.ts`, `src/lib/passkey-hint.test.ts`, `src/components/auth/passkey-hint.tsx`
- Modify: `src/hooks/use-auth.ts`, `src/hooks/use-passkeys.ts`, `src/pages/home.tsx`, `src/pages/datenschutz.tsx`

**Interfaces:**
- Consumes: `isPasskeyAvailable`, `registerPasskey`, `passkeyErrorMessage`
- Produces: `requestPasskeyHint(): void`, `finishPasskeyHint(): void`, `isPasskeyHintOpen(): boolean` (localStorage `kommit_passkey_hint`: `"offen"` | `"erledigt"`)

- [ ] **Step 1: Tests schreiben.** Ohne Wert → `false`; nach `requestPasskeyHint` → `true`; nach `finishPasskeyHint` → `false`; danach erneut `requestPasskeyHint` → bleibt `false`.

- [ ] **Step 2:** `pnpm test` → FAIL.

- [ ] **Step 3: Implementieren.** `requestPasskeyHint` nach erfolgreichem `verifyOtp`. `finishPasskeyHint` nach Passkey-Login, nach dem Hinzufuegen (auch in den Einstellungen) und bei „Nicht jetzt“. Karte oben auf der Startseite, nur wenn `isPasskeyAvailable() && isPasskeyHintOpen()`: „Naechstes Mal ohne Code?“ / „Melde dich per Fingerabdruck, Gesicht oder Geraete-PIN an.“ / „Einrichten“ / „Nicht jetzt“. Bei Fehlern bleibt sie mit Meldung stehen. In der Datenschutzerklaerung, Abschnitt 7, in der Klammer ergaenzen: „ob du den Passkey-Hinweis schon gesehen hast“.

- [ ] **Step 4:** `pnpm test` → PASS. Pruefskript: Karte erscheint nach Telegram-Login, verschwindet nach „Einrichten“ und nach „Nicht jetzt“, auch nach Neuladen.

- [ ] **Step 5:** Commit `feat: Passkey nach dem Telegram-Login anbieten`

### Task 5: Dokumentation und Live-Test

**Files:**
- Modify: `README.md` (Auth-Zeile, `pnpm test`), `CLAUDE.md` (Command `pnpm test`), `docs/Kommit_Projektplan.md` (Funktionstabelle, 10.1 Login)

- [ ] **Step 1:** Dokumentation ergaenzen; im Projektplan festhalten, dass die Relying Party ID nicht geaendert werden darf. Commit `docs: Passkey-Login`

- [ ] **Step 2: Live-Test auf `https://kommit.dcg-lh.org`.** Geht wegen der Domain-Bindung erst nach dem Deployment und braucht echte Geraete:
  - iPhone in Safari und als installierte App; Android in Chrome und als installierte App: einrichten, abmelden, mit Passkey anmelden.
  - Eintrag in der Passwortverwaltung heisst „Kommit-Konto“, ohne Nummer.
  - Passkey in Kommit loeschen, dann damit anmelden: Fehlermeldung, Telegram-Login geht.
  - Testkonto mit Passkey loeschen: Login damit scheitert, Passkey ist im Supabase-Dashboard weg. Sonst `delete-account` vor `deleteUser` um `auth.admin.passkey.listPasskeys` / `deletePasskey` erweitern.

**Zurueckrollen:** Schalter im Supabase-Dashboard aus. Der Login zeigt dann „Passkeys sind gerade nicht verfuegbar“, Telegram funktioniert weiter. Relying Party ID dabei nicht aendern.
