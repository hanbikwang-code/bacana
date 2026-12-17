import {
  CalendarDays,
  HeartPulse,
  Utensils,
  Plane,
  Trophy,
  PartyPopper,
  Lock,
  EyeOff,
} from "lucide-react";

export function CategoryIcon({
  category,
  className = "w-3.5 h-3.5",
}: {
  category: string;
  className?: string;
}) {
  switch (category) {
    case "HEALTH":
      return <HeartPulse className={className} />;
    case "FOOD":
      return <Utensils className={className} />;
    case "TRAVEL":
      return <Plane className={className} />;
    case "SPORTS":
      return <Trophy className={className} />;
    case "CELEBRATION":
      return <PartyPopper className={className} />;
    default:
      return <CalendarDays className={className} />;
  }
}

export function VisibilityBadgeIcon({
  visibility,
  className = "w-3 h-3",
}: {
  visibility: string;
  className?: string;
}) {
  if (visibility === "PRIVATE") {
    return <Lock className={className} />;
  }
  if (visibility === "BUSY_ONLY") {
    return <EyeOff className={className} />;
  }
  return null;
}
