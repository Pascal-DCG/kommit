// supabase/functions/delete-account/index.ts
// Loescht das Konto des eingeloggten Users samt aller Daten. Die User-ID kommt
// ausschliesslich aus dem geprueften Token, nie aus dem Request-Body.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

function json(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "Nicht erlaubt." }, 405);

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const token = (req.headers.get("Authorization") ?? "").replace(
      /^Bearer\s+/i,
      "",
    );
    const { data: { user }, error: userErr } = await supabase.auth.getUser(
      token,
    );
    if (userErr || !user) return json({ error: "Nicht eingeloggt." }, 401);

    // Alles ohne Fremdschluessel zuerst. Das Konto selbst kommt zuletzt, damit
    // man es nach einem Fehler einfach nochmal versuchen kann.
    const avatars = supabase.storage.from("avatars");
    const { data: files, error: listErr } = await avatars.list(user.id);
    if (listErr) throw listErr;
    if (files.length > 0) {
      const { error } = await avatars.remove(
        files.map((f) => `${user.id}/${f.name}`),
      );
      if (error) throw error;
    }

    const { error: archiveErr } = await supabase
      .from("listings_archive")
      .delete()
      .eq("user_id", user.id);
    if (archiveErr) throw archiveErr;

    if (user.phone) {
      // Auth speichert die Nummer ohne "+", otp_requests mit
      const { error } = await supabase
        .from("otp_requests")
        .delete()
        .eq("phone", `+${user.phone.replace(/\D/g, "")}`);
      if (error) throw error;
    }

    // Kaskadiert auf profiles -> listings, push_subscriptions, favorite_places
    const { error: deleteErr } = await supabase.auth.admin.deleteUser(user.id);
    if (deleteErr) throw deleteErr;

    return json({ deleted: true }, 200);
  } catch (error) {
    console.error("delete-account:", (error as Error).message);
    return json(
      { error: "Konto konnte nicht geloescht werden. Bitte versuche es nochmal." },
      500,
    );
  }
});
