-- =====================================================
-- Kommit — gefundene Adresse zu Favoriten-Orten merken
-- =====================================================
-- label ist der eigene Text (z.B. "Scheune"). address zeigt, zu welchem Ort
-- lat/lng wirklich gehoeren. NULL = (noch) nicht bekannt.
-- Rechte und RLS gelten bereits fuer die ganze Tabelle.
ALTER TABLE public.favorite_places ADD COLUMN IF NOT EXISTS address TEXT;
