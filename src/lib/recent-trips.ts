import type { GeocodingResult } from "@/hooks/use-geocoding";
import { toSlot, type TimeSlot } from "@/lib/departure-times";
import { DEMO_FAVORITES, DEMO_LISTINGS, isDemoMode } from "@/lib/demo";
import type { ListingType } from "@/types";

export interface RecentTrip {
  type: ListingType;
  origin: GeocodingResult;
  destination: GeocodingResult;
  /** null = spontane Fahrt ("in 15 Min") ohne uebliche Zeit */
  slot: TimeSlot | null;
  seats: number;
}

const STORAGE_KEY = "kommit_recent_trips";
const MAX_TRIPS = 2;

const isPlace = (p: GeocodingResult | undefined) =>
  typeof p?.label === "string" && typeof p.city === "string";

const isTrip = (t: RecentTrip | null) =>
  (t?.type === "angebot" || t?.type === "anfrage") &&
  isPlace(t.origin) &&
  isPlace(t.destination) &&
  (t.slot === null || /^[0-6]\|\d{2}:\d{2}$/.test(t.slot)) &&
  Number.isInteger(t.seats);

const sameRoute = (a: RecentTrip, b: RecentTrip) =>
  a.type === b.type &&
  a.origin.label === b.origin.label &&
  a.destination.label === b.destination.label;

function demoTrips(): RecentTrip[] {
  const from = DEMO_LISTINGS[0];
  const to = DEMO_FAVORITES[0];
  if (!from || !to) return [];
  return [
    {
      type: "angebot",
      origin: {
        label: from.origin_label,
        city: from.origin_city,
        lat: from.origin_lat,
        lng: from.origin_lng,
      },
      destination: {
        label: to.label,
        city: to.city,
        lat: to.lat,
        lng: to.lng,
      },
      slot: "0|09:30",
      seats: 3,
    },
  ];
}

/**
 * Letzte Fahrten dieses Geraets, neueste zuerst. Sie koennen Privatadressen
 * enthalten und werden deshalb nur demselben Konto wieder angezeigt.
 */
export function recentTrips(userId: string | undefined): RecentTrip[] {
  if (isDemoMode()) return demoTrips();
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return raw?.userId === userId && Array.isArray(raw?.trips)
      ? raw.trips.filter(isTrip)
      : [];
  } catch {
    return [];
  }
}

export function rememberTrip(
  userId: string,
  data: Omit<RecentTrip, "slot"> & {
    departureAt: string;
    spontaneous: boolean;
  },
) {
  if (isDemoMode()) return;
  const trip: RecentTrip = {
    type: data.type,
    origin: data.origin,
    destination: data.destination,
    slot: data.spontaneous ? null : toSlot(data.departureAt),
    seats: data.seats,
  };
  const previous = recentTrips(userId);
  // Eine spontane Fahrt soll die uebliche Zeit dieser Strecke nicht loeschen
  trip.slot ??= previous.find((t) => sameRoute(t, trip))?.slot ?? null;
  const trips = [trip, ...previous.filter((t) => !sameRoute(t, trip))];
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ userId, trips: trips.slice(0, MAX_TRIPS) }),
    );
  } catch {
    // Speicher voll oder gesperrt — Vorschlaege sind verzichtbar
  }
}

export function forgetTrips() {
  localStorage.removeItem(STORAGE_KEY);
}
