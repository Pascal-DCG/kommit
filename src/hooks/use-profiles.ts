import { useCallback, useEffect, useState } from "react";
import { DEMO_PROFILES, isDemoMode } from "@/lib/demo";
import { loadProfiles } from "@/lib/profiles";
import type { Profile } from "@/types";

export function useProfiles(userIds: string[]) {
  const [profiles, setProfiles] = useState<Record<string, Profile>>(() =>
    isDemoMode() ? { ...DEMO_PROFILES } : {},
  );

  const fetchProfiles = useCallback(async (ids: string[]) => {
    if (isDemoMode()) return;
    const missing = ids.filter((id) => !profiles[id]);
    if (missing.length === 0) return;

    const loaded = await loadProfiles(missing);
    setProfiles((prev) => {
      const next = { ...prev };
      for (const p of loaded) {
        next[p.id] = p;
      }
      return next;
    });
  }, [profiles]);

  useEffect(() => {
    if (userIds.length > 0) {
      fetchProfiles(userIds);
    }
  }, [userIds.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  return profiles;
}
