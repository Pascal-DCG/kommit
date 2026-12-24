import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEMO_FAVORITES, isDemoMode } from "@/lib/demo";
import type { GeocodingResult } from "@/hooks/use-geocoding";
import type { FavoritePlace } from "@/types";

export function useFavoritePlaces(userId: string | undefined) {
  const demo = isDemoMode();
  const [favorites, setFavorites] = useState<FavoritePlace[]>(() =>
    demo ? [...DEMO_FAVORITES] : [],
  );

  useEffect(() => {
    if (demo || !userId) return;
    let active = true;
    supabase
      .from("favorite_places")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        // Fehler bewusst ignorieren: Einstellen geht auch ohne Favoriten
        if (active && data) setFavorites(data);
      });
    return () => {
      active = false;
    };
  }, [demo, userId]);

  const addFavorite = useCallback(
    async (place: GeocodingResult) => {
      if (!userId) return;
      const row = { user_id: userId, ...place };

      if (demo) {
        const mock: FavoritePlace = {
          ...row,
          id: crypto.randomUUID(),
          name: null,
          created_at: new Date().toISOString(),
        };
        DEMO_FAVORITES.push(mock);
        setFavorites([...DEMO_FAVORITES]);
        return;
      }

      const { data, error } = await supabase
        .from("favorite_places")
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      setFavorites((prev) => [...prev, data]);
    },
    [demo, userId],
  );

  const renameFavorite = useCallback(
    async (id: string, name: string) => {
      const value = name.trim() || null;
      if (demo) {
        const found = DEMO_FAVORITES.find((f) => f.id === id);
        if (found) found.name = value;
      } else {
        const { error } = await supabase
          .from("favorite_places")
          .update({ name: value })
          .eq("id", id);
        if (error) throw error;
      }
      setFavorites((prev) =>
        prev.map((f) => (f.id === id ? { ...f, name: value } : f)),
      );
    },
    [demo],
  );

  const removeFavorite = useCallback(
    async (id: string) => {
      if (demo) {
        const idx = DEMO_FAVORITES.findIndex((f) => f.id === id);
        if (idx !== -1) DEMO_FAVORITES.splice(idx, 1);
      } else {
        const { error } = await supabase
          .from("favorite_places")
          .delete()
          .eq("id", id);
        if (error) throw error;
      }
      setFavorites((prev) => prev.filter((f) => f.id !== id));
    },
    [demo],
  );

  return { favorites, addFavorite, renameFavorite, removeFavorite };
}
