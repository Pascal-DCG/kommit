import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { routeUrl } from "@/lib/route-url";

interface RouteLinkProps {
  icon: LucideIcon;
  label: string;
  lat: number | null;
  lng: number | null;
}

export function RouteLink({ icon: Icon, label, lat, lng }: RouteLinkProps) {
  return (
    <a
      href={routeUrl(label, lat, lng)}
      target="_blank"
      rel="noreferrer"
      aria-label={`Route zu ${label} in der Karten-App oeffnen`}
      className="flex min-h-11 items-center gap-3 px-4 py-3 text-sm hover:bg-muted/50"
    >
      <Icon aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1">{label}</span>
      <span className="flex shrink-0 items-center gap-1 font-medium underline underline-offset-4">
        Route
        <ArrowUpRight aria-hidden className="h-4 w-4" />
      </span>
    </a>
  );
}
