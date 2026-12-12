import { BookOpen, Globe, Lectern, Mic2, Presentation, Store, Ticket, Trophy, type LucideIcon } from "lucide-react";
import type { EventType } from "@/types/db";

export const EVENT_TYPE_ICONS: Record<EventType, LucideIcon> = {
  competition: Trophy,
  workshop: BookOpen,
  stall: Store,
  exhibition: Presentation,
  panel: Mic2,
  online: Globe,
  pass: Ticket,
  talk: Lectern,
};
