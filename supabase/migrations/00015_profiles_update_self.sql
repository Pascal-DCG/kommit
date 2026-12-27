-- =====================================================
-- Kommit — Profile aendert nur die Person selbst
-- =====================================================
-- Bisher durften Admins fremde Profile aendern, also auch show_phone
-- einschalten und so ausgeblendete Nummern lesen. Die App nutzt dieses Recht
-- nicht. Mehrfaches Ausfuehren ist unschaedlich.
DROP POLICY IF EXISTS profiles_update_self_or_admin ON public.profiles;
DROP POLICY IF EXISTS profiles_update_self ON public.profiles;
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
