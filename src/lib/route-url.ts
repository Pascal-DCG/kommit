/**
 * Link zur Karten-App mit Route vom aktuellen Standort zum Ziel. Den Standort
 * ermittelt die Karten-App selbst. Ohne Koordinaten sucht sie nach dem Text.
 */
export function routeUrl(
  label: string,
  lat: number | null,
  lng: number | null,
): string {
  const destination = encodeURIComponent(
    lat !== null && lng !== null ? `${lat},${lng}` : label,
  );
  // iPads melden sich als "Macintosh"
  const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  return isApple
    ? `https://maps.apple.com/?daddr=${destination}&dirflg=d`
    : `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}
