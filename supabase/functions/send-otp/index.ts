// supabase/functions/send-otp/index.ts
import { createClient } from "jsr:@supabase/supabase-js@2";
import { ipNetwork, pseudonym } from "../_shared/otp-limit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const LIMIT_MESSAGES: Record<string, string> = {
  phone:
    "Fuer diese Nummer wurden zu viele Codes angefordert. Bitte versuche es in einer Stunde nochmal.",
  ip: "Zu viele Anfragen aus deinem Netz. Bitte versuche es in einer Stunde nochmal.",
  total:
    "Gerade koennen keine Codes mehr verschickt werden. Bitte versuche es morgen nochmal.",
};

// Normalisiert auf E.164 (+49...) und entfernt die nationale Trunk-0,
// damit "+490151..." und "+49151..." nicht als zwei Accounts enden.
function normalizePhoneDE(raw: string): string {
  let s = (raw ?? "").replace(/[^\d+]/g, "");
  if (!s) return "";
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (!s.startsWith("+") && s.startsWith("49")) s = "+" + s;
  if (s.startsWith("0")) s = "+49" + s.slice(1);
  if (!s.startsWith("+")) s = "+49" + s;
  return s.replace(/^\+490+/, "+49");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const phone = normalizePhoneDE(body.phone);

    // Wie isValidPhoneDE in der App: nur deutsche Nummern
    if (!/^\+49\d{6,13}$/.test(phone)) {
      return new Response(
        JSON.stringify({ error: "Ungueltige Telefonnummer" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Service-Role-Key, umgeht RLS
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, serviceRoleKey);

    // KOSTEN: Limits vor dem Aufruf von Telegram. x-forwarded-for bewusst nicht
    // nutzen, das kann der Aufrufer selbst setzen.
    const ip = req.headers.get("cf-connecting-ip")?.trim();
    if (!ip) console.warn("send-otp: cf-connecting-ip fehlt, kein IP-Limit");
    const { data: limit, error: limitErr } = await supabase.rpc(
      "take_otp_send",
      {
        p_phone_hash: await pseudonym(phone, serviceRoleKey),
        p_ip_hash: ip ? await pseudonym(ipNetwork(ip), serviceRoleKey) : null,
      },
    );
    if (limit !== "ok") {
      if (limitErr) console.error("send-otp: Limit:", limitErr.message);
      const message = LIMIT_MESSAGES[limit];
      return new Response(
        JSON.stringify({
          error: message ??
            "Der Code kann gerade nicht verschickt werden. Bitte versuche es spaeter nochmal.",
        }),
        {
          status: message ? 429 : 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Telegram Gateway aufrufen
    const tgResponse = await fetch(
      "https://gatewayapi.telegram.org/sendVerificationMessage",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${Deno.env.get("TELEGRAM_GATEWAY_TOKEN")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone_number: phone,
          code_length: 6,
          ttl: 300, // 5 Min gueltig
        }),
      },
    );

    const tgData = await tgResponse.json();

    if (!tgData.ok) {
      return new Response(
        JSON.stringify({ error: tgData.error || "Telegram-Fehler" }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // request_id temporaer speichern; ein neuer Code hat wieder alle Versuche
    const { error: otpErr } = await supabase.from("otp_requests").upsert(
      {
        phone,
        request_id: tgData.result.request_id,
        created_at: new Date().toISOString(),
        attempts: 0,
      },
      { onConflict: "phone" },
    );
    // Ohne gespeicherte request_id kann verify-otp den Code nicht pruefen
    if (otpErr) throw otpErr;

    // Die App liest request_id noch; verify-otp nutzt nur die gespeicherte
    return new Response(
      JSON.stringify({ ok: true, request_id: tgData.result.request_id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
