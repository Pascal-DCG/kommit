/**
 * Merkt sich je Geraet, ob nach dem Telegram-Login noch ein Passkey angeboten
 * werden soll. "erledigt" ist endgueltig, der Hinweis kommt nur einmal.
 */
const STORAGE_KEY = "kommit_passkey_hint";

export function requestPasskeyHint() {
  if (localStorage.getItem(STORAGE_KEY) !== "erledigt") {
    localStorage.setItem(STORAGE_KEY, "offen");
  }
}

export function finishPasskeyHint() {
  localStorage.setItem(STORAGE_KEY, "erledigt");
}

export function isPasskeyHintOpen(): boolean {
  return localStorage.getItem(STORAGE_KEY) === "offen";
}
