import type { Database } from "./database";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type Profile = Omit<ProfileRow, "phone" | "telegram_chat_id"> & {
  /** null = nicht freigegeben; die Datenbank gibt die Nummer dann nicht heraus */
  phone: string | null;
};
export type Listing = Database["public"]["Tables"]["listings"]["Row"];
export type ListingInsert = Database["public"]["Tables"]["listings"]["Insert"];
export type ListingUpdate = Database["public"]["Tables"]["listings"]["Update"];
export type PushSubscription = Database["public"]["Tables"]["push_subscriptions"]["Row"];
export type LegalContact = Omit<
  Database["public"]["Tables"]["legal_contact"]["Row"],
  "id"
>;
export type FavoritePlace = Database["public"]["Tables"]["favorite_places"]["Row"];
export type FavoritePlaceUpdate = Database["public"]["Tables"]["favorite_places"]["Update"];

export type { ListingType, UserRole, Database } from "./database";
