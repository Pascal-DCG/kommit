-- =====================================================
-- Kommit — phone und telegram_chat_id nicht mehr direkt lesbar
-- =====================================================
-- ERST ausfuehren, wenn die App mit get_phones() (00011) online ist und die
-- Geraete sie geladen haben. Aeltere App-Versionen lesen profiles mit
-- select("*") und scheitern danach mit 42501.
-- Nummern liefert nur noch get_phones(): die eigene oder freigegebene.
-- Mehrfaches Ausfuehren ist unschaedlich.
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (
  id, first_name, last_name, show_phone, role,
  avatar_color, avatar_url, created_at, updated_at
) ON public.profiles TO authenticated;
