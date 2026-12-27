-- =====================================================
-- Kommit — Verantwortlicher fuer Datenschutz und Impressum
-- =====================================================
-- Genau eine Zeile, die Admins in der App pflegen. Bewusst oeffentlich lesbar:
-- beide Seiten muessen auch ohne Login vollstaendig sein.
-- Mehrfaches Ausfuehren ist unschaedlich.
CREATE TABLE IF NOT EXISTS public.legal_contact (
  id       BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  name     TEXT NOT NULL CHECK (btrim(name) <> '' AND length(name) <= 200),
  address  TEXT NOT NULL CHECK (btrim(address) <> '' AND length(address) <= 500),
  email    TEXT NOT NULL CHECK (btrim(email) <> '' AND length(email) <= 200)
);

ALTER TABLE public.legal_contact ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS legal_contact_read ON public.legal_contact;
CREATE POLICY legal_contact_read ON public.legal_contact
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS legal_contact_insert_admin ON public.legal_contact;
CREATE POLICY legal_contact_insert_admin ON public.legal_contact
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS legal_contact_update_admin ON public.legal_contact;
CREATE POLICY legal_contact_update_admin ON public.legal_contact
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE ALL ON public.legal_contact FROM anon, authenticated;
GRANT SELECT ON public.legal_contact TO anon, authenticated;
GRANT INSERT, UPDATE ON public.legal_contact TO authenticated;
