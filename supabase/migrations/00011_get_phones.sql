-- =====================================================
-- Kommit — Telefonnummern nur ueber eine gepruefte Funktion
-- =====================================================
-- show_phone = false blendete die Nummer bisher nur in der Oberflaeche aus;
-- ueber die API konnte sie jeder Eingeloggte lesen. Diese Funktion liefert eine
-- Nummer nur der Person selbst oder wenn sie freigegeben ist (gilt auch fuer
-- Admins). Der direkte Zugriff auf die Spalte wird in einer spaeteren
-- Migration entzogen, sobald die App diese Funktion benutzt.
-- Mehrfaches Ausfuehren ist unschaedlich.
CREATE OR REPLACE FUNCTION public.get_phones(p_ids UUID[])
RETURNS TABLE (id UUID, phone TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.phone
  FROM public.profiles AS p
  WHERE p.id = ANY (p_ids)
    AND (p.show_phone OR p.id = (SELECT auth.uid()));
$$;

REVOKE ALL ON FUNCTION public.get_phones(UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_phones(UUID[]) TO authenticated;
