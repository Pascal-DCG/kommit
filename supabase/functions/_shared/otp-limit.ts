// Pseudonymisiert Nummer und IP fuer die Limits aus Migration 00012.

/** IPv6-Anschluesse haben ein ganzes /64-Netz; sonst waere das Limit wirkungslos */
export function ipNetwork(ip: string): string {
  const mapped = ip.match(/^::ffff:(\d+(?:\.\d+){3})$/i);
  if (mapped) return mapped[1];
  if (!ip.includes(":")) return ip;

  const [head, tail] = ip.toLowerCase().split("::");
  const before = head ? head.split(":") : [];
  const after = tail ? tail.split(":") : [];
  const zeros = Array(Math.max(0, 8 - before.length - after.length)).fill("0");
  return [...before, ...zeros, ...after]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
}

/**
 * HMAC statt einfachem Hash: Telefonnummern sind so kurz, dass man einen Hash
 * ohne geheimen Schluessel durch Ausprobieren zurueckrechnen koennte.
 */
export async function pseudonym(value: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`kommit-otp-limit:${value}`),
  );
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
