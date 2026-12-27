import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  browserSupportsWebAuthn,
  startRegistration,
} from "@simplewebauthn/browser";
import { isDemoMode } from "@/lib/demo";
import {
  deviceLabel,
  isPasskeyAvailable,
  passkeyErrorMessage,
  registerPasskey,
} from "@/lib/passkey";
import { supabase } from "@/lib/supabase";

vi.mock("@simplewebauthn/browser", () => ({
  browserSupportsWebAuthn: vi.fn(),
  startRegistration: vi.fn(),
}));
vi.mock("@/lib/demo", () => ({ isDemoMode: vi.fn() }));
vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      passkey: {
        startRegistration: vi.fn(),
        verifyRegistration: vi.fn(),
        update: vi.fn(),
      },
    },
  },
}));

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";

const onHost = (hostname: string) =>
  vi.stubGlobal("window", { location: { hostname } });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(browserSupportsWebAuthn).mockReturnValue(true);
  vi.mocked(isDemoMode).mockReturnValue(false);
  onHost("kommit.dcg-lh.org");
});
afterEach(() => vi.unstubAllGlobals());

describe("isPasskeyAvailable", () => {
  it("ist auf der Kommit-Domain verfuegbar", () => {
    expect(isPasskeyAvailable()).toBe(true);
  });

  it.each(["kommit-git-x.vercel.app", "localhost"])(
    "fehlt auf %s, weil Passkeys an die Domain gebunden sind",
    (hostname) => {
      onHost(hostname);
      expect(isPasskeyAvailable()).toBe(false);
    },
  );

  it("fehlt im Demo-Modus", () => {
    vi.mocked(isDemoMode).mockReturnValue(true);
    expect(isPasskeyAvailable()).toBe(false);
  });

  it("fehlt ohne Browser-Unterstuetzung", () => {
    vi.mocked(browserSupportsWebAuthn).mockReturnValue(false);
    expect(isPasskeyAvailable()).toBe(false);
  });
});

describe("deviceLabel", () => {
  it.each([
    [IPHONE, "iPhone"],
    ["Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X)", "iPad"],
    ["Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0", "Android-Geraet"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "Mac"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Windows-PC"],
    ["", "Mein Geraet"],
  ])("%s", (userAgent, label) => {
    expect(deviceLabel(userAgent)).toBe(label);
  });
});

describe("passkeyErrorMessage", () => {
  const LOGIN_DEFAULT =
    "Das hat nicht geklappt. Versuche es nochmal oder fordere einen Code an.";
  const cancelled = Object.assign(new Error("x"), { name: "NotAllowedError" });

  it.each([
    [
      "Abbruch",
      cancelled,
      "Anmeldung abgebrochen. Versuche es nochmal oder fordere einen Code an.",
      "Abgebrochen. Es wurde kein Passkey gespeichert.",
    ],
    [
      "Abbruch, von Supabase verpackt",
      { code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", cause: cancelled },
      "Anmeldung abgebrochen. Versuche es nochmal oder fordere einen Code an.",
      "Abgebrochen. Es wurde kein Passkey gespeichert.",
    ],
    [
      "abgeloester Dialog",
      { code: "ERROR_CEREMONY_ABORTED" },
      "Anmeldung abgebrochen. Versuche es nochmal oder fordere einen Code an.",
      "Abgebrochen. Es wurde kein Passkey gespeichert.",
    ],
    [
      "Zeit abgelaufen",
      { code: "webauthn_challenge_expired" },
      "Das hat zu lange gedauert. Bitte versuche es nochmal.",
      "Das hat zu lange gedauert. Bitte versuche es nochmal.",
    ],
    [
      "Server kennt den Passkey schon",
      { code: "webauthn_credential_exists" },
      LOGIN_DEFAULT,
      "Auf diesem Geraet gibt es schon einen Passkey fuer dein Konto.",
    ],
    [
      "Geraet kennt das Konto schon",
      { code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" },
      LOGIN_DEFAULT,
      "Auf diesem Geraet gibt es schon einen Passkey fuer dein Konto.",
    ],
    [
      "zu viele Passkeys",
      { code: "too_many_passkeys" },
      LOGIN_DEFAULT,
      "Du hast schon die Hoechstzahl an Passkeys. Loesche zuerst einen alten.",
    ],
    [
      "in Supabase abgeschaltet",
      { code: "passkey_disabled" },
      "Passkeys sind gerade nicht verfuegbar. Bitte fordere einen Code an.",
      "Passkeys sind gerade nicht verfuegbar.",
    ],
    [
      "unbekannt",
      new Error("boom"),
      LOGIN_DEFAULT,
      "Das hat nicht geklappt. Bitte versuche es nochmal.",
    ],
    [
      "kein Fehlerobjekt",
      undefined,
      LOGIN_DEFAULT,
      "Das hat nicht geklappt. Bitte versuche es nochmal.",
    ],
  ])("%s", (_name, error, login, register) => {
    expect(passkeyErrorMessage(error, "login")).toBe(login);
    expect(passkeyErrorMessage(error, "register")).toBe(register);
  });
});

describe("registerPasskey", () => {
  const api = vi.mocked(supabase.auth.passkey);
  const ok = <T>(data: T) => ({ data, error: null }) as never;
  const failed = (error: Error) => ({ data: null, error }) as never;

  beforeEach(() => {
    vi.stubGlobal("navigator", { userAgent: IPHONE });
    api.startRegistration.mockResolvedValue(
      ok({
        challenge_id: "challenge-1",
        options: {
          challenge: "abc",
          user: {
            id: "user-handle",
            name: "4915112345678@phone.kommit.app",
            displayName: "+4915112345678",
          },
        },
      }),
    );
    vi.mocked(startRegistration).mockResolvedValue({ id: "cred" } as never);
    api.verifyRegistration.mockResolvedValue(ok({ id: "passkey-1" }));
    api.update.mockResolvedValue(ok({ id: "passkey-1" }));
  });

  it("zeigt auf dem Geraet weder Namen noch Telefonnummer", async () => {
    await registerPasskey();
    const { optionsJSON } = vi.mocked(startRegistration).mock.calls[0]![0];
    expect(optionsJSON.challenge).toBe("abc");
    expect(optionsJSON.user).toEqual({
      id: "user-handle",
      name: "Kommit-Konto",
      displayName: "Kommit-Konto",
    });
  });

  it("speichert den Passkey mit dem Geraetetyp als Bezeichnung", async () => {
    await registerPasskey();
    expect(api.verifyRegistration).toHaveBeenCalledWith({
      challengeId: "challenge-1",
      credential: { id: "cred" },
    });
    expect(api.update).toHaveBeenCalledWith({
      passkeyId: "passkey-1",
      friendlyName: "iPhone",
    });
  });

  it("gelingt auch, wenn nur die Bezeichnung nicht gespeichert wird", async () => {
    api.update.mockResolvedValue(failed(new Error("update")));
    await expect(registerPasskey()).resolves.toBeUndefined();
    api.update.mockRejectedValue(new Error("offline"));
    await expect(registerPasskey()).resolves.toBeUndefined();
  });

  it("reicht Fehler beim Start weiter", async () => {
    const error = new Error("start");
    api.startRegistration.mockResolvedValue(failed(error));
    await expect(registerPasskey()).rejects.toBe(error);
    expect(startRegistration).not.toHaveBeenCalled();
  });

  it("reicht Fehler bei der Pruefung weiter", async () => {
    const error = new Error("verify");
    api.verifyRegistration.mockResolvedValue(failed(error));
    await expect(registerPasskey()).rejects.toBe(error);
  });
});
