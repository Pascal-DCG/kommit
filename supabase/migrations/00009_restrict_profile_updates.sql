-- =====================================================
-- Kommit — Nutzer duerfen ihre Rolle nicht selbst aendern
-- =====================================================
-- 00004 erlaubt authenticated das Aendern ALLER Spalten von profiles. Die
-- RLS-Policy prueft nur die Zeile, nicht die Spalte -> jeder Nutzer koennte
-- sich ueber die API selbst role = 'admin' setzen.
--
-- Loesung: UPDATE nur fuer die Spalten, die man in der App bearbeiten kann.
-- In der Produktiv-Datenbank galt das bereits (von Hand gesetzt); mehrfaches
-- Ausfuehren ist unschaedlich.

REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (first_name, last_name, show_phone, avatar_color, avatar_url)
  ON public.profiles TO authenticated;
