import { supabase } from "@/lib/supabase";
import { DEMO_PROFILES, isDemoMode } from "@/lib/demo";
import type { Profile } from "@/types";

// Ausdruecklich benennen: select("*") scheitert, weil phone und
// telegram_chat_id fuer Nutzer gesperrt sind.
const PROFILE_COLUMNS =
  "id, first_name, last_name, show_phone, role, avatar_color, avatar_url, created_at, updated_at";

/**
 * Laedt Profile samt Telefonnummer. Die Datenbank liefert eine Nummer nur fuer
 * das eigene Profil oder wenn sie freigegeben ist, sonst bleibt phone null.
 */
export async function loadProfiles(ids: string[]): Promise<Profile[]> {
  if (isDemoMode()) return ids.flatMap((id) => DEMO_PROFILES[id] ?? []);

  const [profiles, phones] = await Promise.all([
    supabase.from("profiles").select(PROFILE_COLUMNS).in("id", ids),
    supabase.rpc("get_phones", { p_ids: ids }),
  ]);

  const rows = (profiles.data ?? []) as Omit<Profile, "phone">[];
  const phoneById = new Map(
    ((phones.data ?? []) as { id: string; phone: string }[]).map((p) => [
      p.id,
      p.phone,
    ]),
  );
  return rows.map((row) => ({ ...row, phone: phoneById.get(row.id) ?? null }));
}
