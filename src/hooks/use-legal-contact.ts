import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isDemoMode } from "@/lib/demo";
import type { LegalContact } from "@/types";

/** Verantwortlicher fuer Datenschutzerklaerung und Impressum (oeffentlich) */
export function useLegalContact() {
  const [contact, setContact] = useState<LegalContact | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    supabase
      .from("legal_contact")
      .select("name, address, email")
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        setContact(data);
        setFailed(!!error);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveContact = useCallback(async (next: LegalContact) => {
    if (!isDemoMode()) {
      const { error } = await supabase
        .from("legal_contact")
        .upsert({ id: true, ...next });
      if (error) throw error;
    }
    setContact(next);
  }, []);

  return { contact, loading, failed, saveContact };
}
