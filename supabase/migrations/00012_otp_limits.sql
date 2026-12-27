-- =====================================================
-- Kommit — Limits fuer Login-Codes
-- =====================================================
-- send-otp laeuft ohne Login und loest kostenpflichtige Nachrichten aus. Vor
-- jedem Versand zaehlt take_otp_send() je Nummer, je IP und insgesamt.
-- Nummer und IP kommen nur als HMAC an (Schluessel liegt in der Function).
-- Mehrfaches Ausfuehren ist unschaedlich.

-- bucket: 'phone:<hash>', 'ip:<hash>' oder 'total'
CREATE TABLE IF NOT EXISTS public.otp_limits (
  bucket        TEXT PRIMARY KEY,
  window_start  TIMESTAMPTZ NOT NULL,
  sent          INTEGER NOT NULL
);
ALTER TABLE public.otp_limits ENABLE ROW LEVEL SECURITY;
-- 00004 vergibt Rechte auf neue Tabellen automatisch, deshalb ausdruecklich
REVOKE ALL ON public.otp_limits FROM anon, authenticated;

-- Reserviert einen Versand. Ergebnis: 'ok' oder das erreichte Limit
-- ('phone', 'ip', 'total'). Abgelehnte Anfragen zaehlen nicht mit.
CREATE OR REPLACE FUNCTION public.take_otp_send(p_phone_hash TEXT, p_ip_hash TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  max_per_phone CONSTANT INTEGER := 5;    -- je Stunde
  max_per_ip    CONSTANT INTEGER := 30;   -- je Stunde
  max_total     CONSTANT INTEGER := 200;  -- je 24 Stunden
  jetzt TIMESTAMPTZ;
BEGIN
  IF p_phone_hash IS NULL THEN
    RAISE EXCEPTION 'p_phone_hash fehlt';
  END IF;

  -- Ein Aufruf nach dem anderen, damit parallele Anfragen nicht durchrutschen
  PERFORM pg_advisory_xact_lock(hashtext('kommit.otp_limits'));
  jetzt := clock_timestamp();

  DELETE FROM public.otp_limits
  WHERE window_start <= jetzt - CASE WHEN bucket = 'total'
    THEN INTERVAL '24 hours' ELSE INTERVAL '1 hour' END;

  IF EXISTS (SELECT 1 FROM public.otp_limits
             WHERE bucket = 'phone:' || p_phone_hash AND sent >= max_per_phone) THEN
    RETURN 'phone';
  END IF;
  IF EXISTS (SELECT 1 FROM public.otp_limits
             WHERE bucket = 'ip:' || p_ip_hash AND sent >= max_per_ip) THEN
    RETURN 'ip';
  END IF;
  IF EXISTS (SELECT 1 FROM public.otp_limits
             WHERE bucket = 'total' AND sent >= max_total) THEN
    RETURN 'total';
  END IF;

  -- Ohne IP (p_ip_hash NULL) zaehlen nur Nummer und Gesamtzahl
  INSERT INTO public.otp_limits AS l (bucket, window_start, sent)
  SELECT b, jetzt, 1
  FROM unnest(ARRAY['phone:' || p_phone_hash, 'ip:' || p_ip_hash, 'total']) AS b
  WHERE b IS NOT NULL
  ON CONFLICT (bucket) DO UPDATE SET sent = l.sent + 1;

  RETURN 'ok';
END;
$$;
REVOKE ALL ON FUNCTION public.take_otp_send(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.take_otp_send(TEXT, TEXT) TO service_role;

-- Fehlversuche: hoechstens 5 Eingaben je verschicktem Code. Zaehlt VOR der
-- Pruefung bei Telegram. NULL = kein Code angefordert oder Versuche verbraucht.
ALTER TABLE public.otp_requests
  ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.take_otp_attempt(p_phone TEXT)
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.otp_requests
  SET attempts = attempts + 1
  WHERE phone = p_phone AND attempts < 5
  RETURNING request_id;
$$;
REVOKE ALL ON FUNCTION public.take_otp_attempt(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.take_otp_attempt(TEXT) TO service_role;

-- Stuendlich aufraeumen, spaetestens nach 24 Stunden ist alles weg. Auch
-- angefangene Anmeldungen: otp_requests enthaelt die Nummer im Klartext.
SELECT cron.schedule('delete-old-otp-data', '15 * * * *', $$
  DELETE FROM public.otp_limits
  WHERE window_start < now() - CASE WHEN bucket = 'total'
    THEN INTERVAL '24 hours' ELSE INTERVAL '1 hour' END;
  DELETE FROM public.otp_requests WHERE created_at < now() - INTERVAL '22 hours';
$$);
