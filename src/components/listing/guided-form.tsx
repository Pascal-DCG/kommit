import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import { OptionButton } from "@/components/common/option-button";
import { GuidedPlaceStep } from "@/components/listing/guided-place-step";
import { GuidedReview } from "@/components/listing/guided-review";
import { GuidedTimeStep } from "@/components/listing/guided-time-step";
import {
  ListingForm,
  type ListingFormData,
} from "@/components/listing/listing-form";
import { useAuthContext } from "@/hooks/use-auth-context";
import { useFavoritePlaces } from "@/hooks/use-favorite-places";
import { resolvePlace, type GeocodingResult } from "@/hooks/use-geocoding";
import { ROUTES } from "@/lib/constants";
import { nextOccurrence, rememberDeparture } from "@/lib/departure-times";
import { formatDateTime } from "@/lib/format";
import { recentTrips, type RecentTrip } from "@/lib/recent-trips";
import type { ListingType } from "@/types";

type Step = "start" | "origin" | "destination" | "time" | "review" | "form";

/** Liegt im Browser-Verlauf, damit die Zurueck-Taste einen Schritt zurueckgeht */
interface StepState {
  step?: Step;
  /** true = nur diese eine Angabe aendern, danach zurueck */
  edit?: boolean;
}

interface PlaceDraft {
  text: string;
  /** null = Koordinaten werden erst beim Einstellen gesucht */
  place: GeocodingResult | null;
}

interface Draft {
  type: ListingType;
  origin?: PlaceDraft;
  destination?: PlaceDraft;
  departureAt?: string;
  spontaneous: boolean;
  seats: number;
  notes: string;
}

const TITLES: Record<Exclude<Step, "start">, string> = {
  origin: "Von wo?",
  destination: "Wohin?",
  time: "Wann?",
  review: "Passt das so?",
  form: "Neuer Eintrag",
};

const toDraft = (place: GeocodingResult): PlaceDraft => ({
  text: place.label,
  place: place.lat !== null && place.lng !== null ? place : null,
});

const seatsLabel = (n: number) => `${n} ${n === 1 ? "Platz" : "Plaetze"}`;

/** Nach dem Neuladen steht der Schritt noch im Verlauf, die Angaben fehlen */
function reachableStep(step: Step, draft: Draft | null): Step {
  if (step === "start" || step === "form") return step;
  if (!draft) return "start";
  if (step === "origin") return step;
  if (!draft.origin) return "start";
  if (step === "destination") return step;
  if (!draft.destination) return "start";
  if (step === "time") return step;
  return draft.departureAt ? step : "start";
}

interface GuidedFormProps {
  /** false = nicht gespeichert (z.B. abgebrochen), Angaben bleiben stehen */
  onSubmit: (data: ListingFormData) => Promise<void | false>;
}

export function GuidedForm({ onSubmit }: GuidedFormProps) {
  const { user } = useAuthContext();
  const { favorites, addFavorite } = useFavoritePlaces(user?.id);
  const navigate = useNavigate();
  const state = useLocation().state as StepState | null;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [trips] = useState(() => recentTrips(user?.id));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const step = reachableStep(state?.step ?? "start", draft);

  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (next: Step, edit = false) =>
    navigate(ROUTES.CREATE, { state: { step: next, edit } satisfies StepState });

  const answer = (changes: Partial<Draft>, next: Step) => {
    setError("");
    setDraft((d) => d && { ...d, ...changes });
    if (state?.edit) navigate(-1);
    else go(next);
  };

  const startNew = (type: ListingType) => {
    setError("");
    setDraft({
      type,
      spontaneous: false,
      seats: type === "angebot" ? 3 : 1,
      notes: "",
    });
    go("origin");
  };

  const repeat = (trip: RecentTrip) => {
    setError("");
    setDraft({
      type: trip.type,
      origin: toDraft(trip.origin),
      destination: toDraft(trip.destination),
      departureAt: trip.slot ? nextOccurrence(trip.slot) : undefined,
      spontaneous: false,
      seats: trip.seats,
      notes: "",
    });
    go(trip.slot ? "review" : "time");
  };

  const savePlace = async (field: "origin" | "destination") => {
    const current = draft?.[field];
    if (!current) return;
    await addFavorite(current.place ?? (await resolvePlace(current.text)));
  };

  const submit = async () => {
    if (!draft?.origin || !draft.destination || !draft.departureAt) return;
    if (new Date(draft.departureAt) < new Date()) {
      setError("Diese Zeit ist schon vorbei. Bitte waehle eine neue.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const [origin, destination] = await Promise.all([
        draft.origin.place ?? resolvePlace(draft.origin.text),
        draft.destination.place ?? resolvePlace(draft.destination.text),
      ]);
      const result = await onSubmit({
        type: draft.type,
        origin,
        destination,
        departureAt: draft.departureAt,
        spontaneous: draft.spontaneous,
        seats: draft.seats,
        notes: draft.notes,
      });
      if (result === false) return;
      if (!draft.spontaneous) rememberDeparture(draft.departureAt);
    } catch (err) {
      setError((err as Error).message || "Etwas ist schiefgelaufen.");
    } finally {
      setLoading(false);
    }
  };

  const nameOf = (label: string) =>
    favorites.find((f) => f.label === label)?.name ?? label;

  const title =
    step !== "start"
      ? TITLES[step]
      : trips.length > 0
        ? "Wohin geht's?"
        : "Was moechtest du?";

  // Im Satz tippbar: aendert nur diese eine Angabe
  const word = (field: "origin" | "destination", text: string) => (
    <button
      type="button"
      onClick={() => go(field, true)}
      className="min-h-[44px] max-w-full break-words text-left font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4"
    >
      {nameOf(text)}
    </button>
  );

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-lg flex-col">
      <div className="flex min-h-[44px] items-center justify-between text-muted-foreground">
        {step === "start" ? (
          <button
            type="button"
            className="ml-auto min-h-[44px]"
            onClick={() => go("form")}
          >
            Alles auf einer Seite
          </button>
        ) : (
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1.5"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4" />
            Zurueck
          </button>
        )}
      </div>

      {draft && (step === "destination" || step === "time") && !state?.edit && (
        <p className="text-lg text-muted-foreground">
          Ich {draft.type === "angebot" ? "biete" : "suche"} eine Fahrt
          {draft.origin && <> von {word("origin", draft.origin.text)}</>}
          {step === "time" && draft.destination && (
            <> nach {word("destination", draft.destination.text)}</>
          )}
        </p>
      )}

      <div className={step === "form" ? "" : "mt-auto"}>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mb-4 mt-5 text-3xl font-bold leading-tight focus:outline-none"
        >
          {title}
        </h1>

        {step === "start" && (
          <div className="space-y-2.5">
            {trips.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Nochmal wie zuletzt
              </p>
            )}
            {trips.map((trip, i) => (
              <OptionButton
                key={i}
                label={`${nameOf(trip.origin.label)} → ${nameOf(trip.destination.label)}`}
                hint={[
                  trip.type === "angebot" ? "Angebot" : "Anfrage",
                  trip.slot && formatDateTime(nextOccurrence(trip.slot)),
                  seatsLabel(trip.seats),
                ]
                  .filter(Boolean)
                  .join(" · ")}
                onClick={() => repeat(trip)}
              />
            ))}
            {trips.length > 0 && (
              <p className="pt-2 text-sm text-muted-foreground">Neue Fahrt</p>
            )}
            <div
              className={
                trips.length > 0 ? "grid grid-cols-2 gap-2.5" : "space-y-2.5"
              }
            >
              <OptionButton
                label="Fahrt anbieten"
                hint={trips.length > 0 ? undefined : "Ich habe Plaetze frei"}
                className={trips.length > 0 ? "!px-2 !text-center" : ""}
                onClick={() => startNew("angebot")}
              />
              <OptionButton
                label="Mitfahrt suchen"
                hint={trips.length > 0 ? undefined : "Ich moechte mitfahren"}
                className={trips.length > 0 ? "!px-2 !text-center" : ""}
                onClick={() => startNew("anfrage")}
              />
            </div>
          </div>
        )}

        {step === "origin" && (
          <GuidedPlaceStep
            key="origin"
            favorites={favorites}
            allowGps
            onSelect={(text, place) =>
              answer({ origin: { text, place } }, "destination")
            }
          />
        )}

        {step === "destination" && (
          <GuidedPlaceStep
            key="destination"
            favorites={favorites.filter((f) => f.label !== draft?.origin?.text)}
            onSelect={(text, place) =>
              answer({ destination: { text, place } }, "time")
            }
          />
        )}

        {step === "time" && (
          <GuidedTimeStep
            onSelect={(departureAt, spontaneous) =>
              answer({ departureAt, spontaneous }, "review")
            }
          />
        )}

        {step === "review" &&
          draft?.origin &&
          draft.destination &&
          draft.departureAt && (
            <GuidedReview
              type={draft.type}
              origin={draft.origin.text}
              destination={draft.destination.text}
              departureAt={draft.departureAt}
              seats={draft.seats}
              notes={draft.notes}
              favorites={favorites}
              loading={loading}
              error={error}
              onEdit={(field) => go(field, true)}
              onSavePlace={savePlace}
              onSeatsChange={(seats) => setDraft({ ...draft, seats })}
              onNotesChange={(notes) => setDraft({ ...draft, notes })}
              onSubmit={submit}
            />
          )}

        {step === "form" && <ListingForm onSubmit={onSubmit} />}
      </div>
    </div>
  );
}
