-- =====================================================
-- Kommit — profiles: nur eigene Angaben aenderbar, nicht die Rolle
-- =====================================================
-- profiles_update_self_or_admin prueft nur, WESSEN Zeile geaendert wird, nicht
-- WELCHE Spalten. Mit dem table-level GRANT aus 00004 konnte sich deshalb jeder
-- eingeloggte User selbst role = 'admin' geben oder phone aendern.
--
-- Loesung: UPDATE nur auf die Spalten, die die App schreibt. Die Policy bleibt.
-- role vergibt weiterhin nur das Dashboard bzw. die Service-Role.
-- Neue, vom User aenderbare Spalten brauchen hier einen eigenen GRANT.
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (first_name, last_name, show_phone, avatar_url, avatar_color)
  ON public.profiles TO authenticated;
