-- =====================================================
-- Kommit — Koordinaten optional (frei getippte Orte)
-- =====================================================
-- Orte duerfen Freitext sein. Findet die Ortssuche nichts, wird der Eintrag
-- ohne Koordinaten gespeichert. find_matches() braucht keine Anpassung:
-- haversine_km(NULL, ...) ergibt NULL, "NULL <= 15" ist nicht wahr -> kein Match.
ALTER TABLE public.listings
  ALTER COLUMN origin_lat      DROP NOT NULL,
  ALTER COLUMN origin_lng      DROP NOT NULL,
  ALTER COLUMN destination_lat DROP NOT NULL,
  ALTER COLUMN destination_lng DROP NOT NULL;

-- Archiv ebenso, sonst scheitert der naechtliche Archivierungs-Cron
ALTER TABLE public.listings_archive
  ALTER COLUMN origin_lat      DROP NOT NULL,
  ALTER COLUMN origin_lng      DROP NOT NULL,
  ALTER COLUMN destination_lat DROP NOT NULL,
  ALTER COLUMN destination_lng DROP NOT NULL;
