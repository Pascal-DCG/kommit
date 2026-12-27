import {
  browserSupportsWebAuthn,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
} from "@simplewebauthn/browser";
import { isDemoMode } from "@/lib/demo";
import { supabase } from "@/lib/supabase";

/**
 * Relying Party ID aus dem Supabase-Dashboard. Nicht mehr aendern: Passkeys
 * sind fest daran gebunden und wuerden alle ungueltig.
 */
export const PASSKEY_DOMAIN = "kommit.dcg-lh.org";

// So heisst der Eintrag in der Passwortverwaltung des Geraets. Supabase wuerde
// eigene Kontodaten eintragen, z.B. den E-Mail-Alias mit der Telefonnummer.
const ACCOUNT_NAME = "Kommit-Konto";

export type PasskeyAction = "login" | "register";

/** Auf Vorschauseiten und localhost wuerde der Browser Passkeys ablehnen */
export function isPasskeyAvailable(): boolean {
  return (
    window.location.hostname === PASSKEY_DOMAIN &&
    !isDemoMode() &&
    browserSupportsWebAuthn()
  );
}

/** Nur der Geraetetyp, damit man Passkeys in der Liste unterscheiden kann */
export function deviceLabel(userAgent: string): string {
  if (/iPhone/.test(userAgent)) return "iPhone";
  if (/iPad/.test(userAgent)) return "iPad";
  if (/Android/.test(userAgent)) return "Android-Geraet";
  if (/Macintosh/.test(userAgent)) return "Mac";
  if (/Windows/.test(userAgent)) return "Windows-PC";
  return "Mein Geraet";
}

const TOO_SLOW = "Das hat zu lange gedauert. Bitte versuche es nochmal.";
const ALREADY_REGISTERED =
  "Auf diesem Geraet gibt es schon einen Passkey fuer dein Konto.";

const MESSAGES: Record<
  PasskeyAction,
  { cancelled: string; fallback: string; byCode: Record<string, string> }
> = {
  login: {
    cancelled:
      "Anmeldung abgebrochen. Versuche es nochmal oder fordere einen Code an.",
    fallback:
      "Das hat nicht geklappt. Versuche es nochmal oder fordere einen Code an.",
    byCode: {
      webauthn_challenge_expired: TOO_SLOW,
      passkey_disabled:
        "Passkeys sind gerade nicht verfuegbar. Bitte fordere einen Code an.",
    },
  },
  register: {
    cancelled: "Abgebrochen. Es wurde kein Passkey gespeichert.",
    fallback: "Das hat nicht geklappt. Bitte versuche es nochmal.",
    byCode: {
      webauthn_challenge_expired: TOO_SLOW,
      webauthn_credential_exists: ALREADY_REGISTERED,
      ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED: ALREADY_REGISTERED,
      too_many_passkeys:
        "Du hast schon die Hoechstzahl an Passkeys. Loesche zuerst einen alten.",
      passkey_disabled: "Passkeys sind gerade nicht verfuegbar.",
    },
  },
};

export function passkeyErrorMessage(
  error: unknown,
  action: PasskeyAction,
): string {
  const { code, name, cause } = (error ?? {}) as {
    code?: string;
    name?: string;
    cause?: { name?: string };
  };
  const { cancelled, fallback, byCode } = MESSAGES[action];
  if (
    name === "NotAllowedError" ||
    cause?.name === "NotAllowedError" ||
    code === "ERROR_CEREMONY_ABORTED"
  ) {
    return cancelled;
  }
  return (code && byCode[code]) || fallback;
}

type PasskeyApi = typeof supabase.auth.passkey;
type ServerCredential = Parameters<
  PasskeyApi["verifyRegistration"]
>[0]["credential"];

/**
 * Legt fuer das angemeldete Konto einen Passkey auf diesem Geraet an. Bewusst
 * nicht supabase.auth.registerPasskey(): Dort laesst sich der angezeigte
 * Kontoname nicht ersetzen.
 */
export async function registerPasskey(): Promise<void> {
  const { passkey } = supabase.auth;

  const start = await passkey.startRegistration();
  if (start.error) throw start.error;
  const { challenge_id, options } = start.data;

  const credential = await startRegistration({
    optionsJSON: {
      ...options,
      user: {
        ...options.user,
        name: ACCOUNT_NAME,
        displayName: ACCOUNT_NAME,
      },
    } as PublicKeyCredentialCreationOptionsJSON,
  });

  const result = await passkey.verifyRegistration({
    challengeId: challenge_id,
    credential: credential as ServerCredential,
  });
  if (result.error) throw result.error;

  // Ab hier ist der Passkey gueltig, eine fehlende Bezeichnung schadet nicht
  await passkey
    .update({
      passkeyId: result.data.id,
      friendlyName: deviceLabel(navigator.userAgent),
    })
    .catch(() => undefined);
}
