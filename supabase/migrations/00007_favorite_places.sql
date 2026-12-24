-- =====================================================
-- Kommit — Favoriten-Orte
-- =====================================================
-- Kann Privatadressen enthalten: bewusst nur fuer den Besitzer lesbar,
-- auch nicht fuer Admins.
CREATE TABLE public.favorite_places (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name        TEXT,              -- privater Name, z.B. "Zuhause"; NULL = label
  label       TEXT NOT NULL,
  city        TEXT NOT NULL,
  lat         DOUBLE PRECISION,  -- NULL = keine Koordinaten bekannt
  lng         DOUBLE PRECISION,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, label)
);

ALTER TABLE public.favorite_places ENABLE ROW LEVEL SECURITY;

CREATE POLICY favorite_places_owner ON public.favorite_places
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

REVOKE ALL ON public.favorite_places FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.favorite_places TO authenticated;
