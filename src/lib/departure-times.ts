import { isDemoMode } from "@/lib/demo";

/** Wochentag (0 = Sonntag) + Uhrzeit, z.B. "0|09:30" */
export type TimeSlot = string;

const STORAGE_KEY = "kommit_departure_times";
const MAX_REMEMBERED = 30;
const MAX_SUGGESTED = 3;
const DEMO_SLOTS: TimeSlot[] = ["0|09:30", "3|19:00"];
const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

export const RELATIVE_TIMES = [
  { minutes: 15, label: "in 15 Min" },
  { minutes: 30, label: "in 30 Min" },
  { minutes: 60, label: "in 1 Std" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Lokale Zeit im Format von <input type="datetime-local"> */
export function toInputValue(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Jetzt + Minuten, aufgerundet auf volle 5 Minuten */
export function inMinutes(minutes: number, now = new Date()): string {
  const step = 5 * 60_000;
  const target = now.getTime() + minutes * 60_000;
  return toInputValue(new Date(Math.ceil(target / step) * step));
}

/** Naechster Termin mit diesem Wochentag und dieser Uhrzeit */
export function nextOccurrence(slot: TimeSlot, now = new Date()): string {
  const [weekday, time] = slot.split("|") as [string, string];
  const [hours, minutes] = time.split(":").map(Number) as [number, number];
  const d = new Date(now);
  d.setDate(d.getDate() + ((Number(weekday) - d.getDay() + 7) % 7));
  d.setHours(hours, minutes, 0, 0);
  if (d <= now) d.setDate(d.getDate() + 7);
  return toInputValue(d);
}

export function slotLabel(slot: TimeSlot): string {
  const [weekday, time] = slot.split("|") as [string, string];
  return `${WEEKDAYS[Number(weekday)]} ${time}`;
}

function readRemembered(): TimeSlot[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((s) => /^[0-6]\|\d{2}:\d{2}$/.test(s))
      : [];
  } catch {
    return [];
  }
}

/** Haeufigste Zeiten zuerst, bei Gleichstand die zuletzt genutzte */
export function usualSlots(): TimeSlot[] {
  if (isDemoMode()) return DEMO_SLOTS;
  const counts = new Map<TimeSlot, number>();
  // Neueste stehen vorn; sort() ist stabil
  for (const s of readRemembered()) counts.set(s, (counts.get(s) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_SUGGESTED)
    .map(([slot]) => slot);
}

export function toSlot(value: string): TimeSlot {
  const d = new Date(value);
  return `${d.getDay()}|${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function rememberDeparture(value: string) {
  if (isDemoMode()) return;
  const slot = toSlot(value);
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([slot, ...readRemembered()].slice(0, MAX_REMEMBERED)),
    );
  } catch {
    // Speicher voll oder gesperrt — Vorschlaege sind verzichtbar
  }
}

export function forgetDepartures() {
  localStorage.removeItem(STORAGE_KEY);
}
