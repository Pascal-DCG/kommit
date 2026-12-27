import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  finishPasskeyHint,
  isPasskeyHintOpen,
  requestPasskeyHint,
} from "@/lib/passkey-hint";

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("ist ohne Telegram-Login geschlossen", () => {
  expect(isPasskeyHintOpen()).toBe(false);
});

it("oeffnet nach einem Telegram-Login", () => {
  requestPasskeyHint();
  expect(isPasskeyHintOpen()).toBe(true);
});

it("kommt nach dem Erledigen auch beim naechsten Telegram-Login nicht wieder", () => {
  requestPasskeyHint();
  finishPasskeyHint();
  expect(isPasskeyHintOpen()).toBe(false);
  requestPasskeyHint();
  expect(isPasskeyHintOpen()).toBe(false);
});
