import { useCallback, useEffect, useState } from "react";
import type { PasskeyListItem } from "@supabase/supabase-js";
import { registerPasskey } from "@/lib/passkey";
import { finishPasskeyHint } from "@/lib/passkey-hint";
import { supabase } from "@/lib/supabase";

/** Passkeys des angemeldeten Kontos */
export function usePasskeys() {
  const [passkeys, setPasskeys] = useState<PasskeyListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.auth.passkey.list();
    setFailed(!!error);
    if (data) setPasskeys(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = useCallback(async () => {
    await registerPasskey();
    finishPasskeyHint();
    await load();
  }, [load]);

  const rename = useCallback(async (id: string, name: string) => {
    const { error } = await supabase.auth.passkey.update({
      passkeyId: id,
      friendlyName: name,
    });
    if (error) throw error;
    setPasskeys((list) =>
      list.map((p) => (p.id === id ? { ...p, friendly_name: name } : p)),
    );
  }, []);

  const remove = useCallback(async (id: string) => {
    const { error } = await supabase.auth.passkey.delete({ passkeyId: id });
    if (error) throw error;
    setPasskeys((list) => list.filter((p) => p.id !== id));
  }, []);

  return { passkeys, loading, failed, add, rename, remove };
}
