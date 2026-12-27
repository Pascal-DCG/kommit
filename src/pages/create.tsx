import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { AppShell } from "@/components/layout/app-shell";
import { GuidedForm } from "@/components/listing/guided-form";
import type { ListingFormData } from "@/components/listing/listing-form";
import {
  DuplicateDialog,
  type DuplicateChoice,
} from "@/components/listing/duplicate-dialog";
import { MatchSheet } from "@/components/listing/match-sheet";
import { useAuthContext } from "@/hooks/use-auth-context";
import { useListings } from "@/hooks/use-listings";
import { useMatches, type MatchResult } from "@/hooks/use-matches";
import { supabase } from "@/lib/supabase";
import { ROUTES } from "@/lib/constants";
import { rememberTrip } from "@/lib/recent-trips";
import type { Listing } from "@/types";

export default function CreatePage() {
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const { createListing, findDuplicate } = useListings();
  const { findMatches } = useMatches();
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [showMatches, setShowMatches] = useState(false);

  const [duplicate, setDuplicate] = useState<Listing | null>(null);
  const resolveChoice = useRef<(choice: DuplicateChoice) => void>(null);

  const askAboutDuplicate = (existing: Listing) =>
    new Promise<DuplicateChoice>((resolve) => {
      resolveChoice.current = resolve;
      setDuplicate(existing);
    });

  const handleChoice = (choice: DuplicateChoice) => {
    setDuplicate(null);
    resolveChoice.current?.(choice);
  };

  const handleSubmit = async (data: ListingFormData) => {
    if (!user) return;

    const existing = await findDuplicate(user.id, data.type, data.departureAt);
    if (existing) {
      const choice = await askAboutDuplicate(existing);
      if (choice === "view") navigate(`/listing/${existing.id}`);
      if (choice !== "create") return false;
    }

    const created = await createListing(
      {
        type: data.type,
        origin_label: data.origin.label,
        origin_city: data.origin.city,
        origin_lat: data.origin.lat,
        origin_lng: data.origin.lng,
        destination_label: data.destination.label,
        destination_city: data.destination.city,
        destination_lat: data.destination.lat,
        destination_lng: data.destination.lng,
        departure_at: new Date(data.departureAt).toISOString(),
        seats: data.seats,
        notes: data.notes || null,
      },
      user.id,
    );

    rememberTrip(user.id, data);

    const matches = await findMatches(created.id);

    if (matches.length > 0) {
      supabase.functions.invoke("send-push", {
        body: { listing_id: created.id },
      }).catch(() => {});
      setMatchResults(matches);
      setShowMatches(true);
    } else {
      navigate(ROUTES.HOME);
    }
  };

  return (
    <AppShell>
      <GuidedForm onSubmit={handleSubmit} />

      <DuplicateDialog existing={duplicate} onChoice={handleChoice} />

      <MatchSheet
        matches={matchResults}
        open={showMatches}
        onClose={() => {
          setShowMatches(false);
          navigate(ROUTES.HOME);
        }}
      />
    </AppShell>
  );
}
