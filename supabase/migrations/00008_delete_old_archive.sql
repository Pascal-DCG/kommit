-- =====================================================
-- Kommit — Archivierte Eintraege nach 90 Tagen loeschen
-- =====================================================
-- Loest die Zusage aus der Datenschutzerklaerung ein. Eintraege kommen
-- 24 Stunden nach Abfahrt ins Archiv, daher 24 Stunden + 90 Tage ab Abfahrt.
-- Laeuft taeglich 03:30 UTC, nach dem Archivieren um 03:00.
-- ACHTUNG: Der erste Lauf entfernt alle bereits aelteren Archiv-Eintraege.
SELECT cron.schedule('delete-old-archive', '30 3 * * *', $$
  DELETE FROM public.listings_archive
  WHERE departure_at < now() - INTERVAL '24 hours' - INTERVAL '90 days';
$$);
