import type { EventRow } from "@/types/db";

type PricedEvent = Pick<EventRow, "registration_fee" | "fee_type" | "is_team_event">;

/**
 * A team's registration_fee is either a flat per-team amount, or a per-person amount
 * multiplied by team size (see the LUMORA 2026 Guidelines doc — e.g. Best Management Team
 * is Rs.300/person x 4, while The Missing Manifest is a flat Rs.500/team).
 */
export function computeEventAmount(event: PricedEvent, teamSize: number): number {
  const fee = event.registration_fee ?? 0;
  if (event.is_team_event && event.fee_type === "per_person") {
    return fee * Math.max(teamSize, 1);
  }
  return fee;
}

export interface PricedSelection {
  event: PricedEvent;
  teamSize: number;
}

/** The cumulative amount charged in a single Easebuzz payment across every event in one registration. */
export function computeCumulativeAmount(selections: PricedSelection[]): number {
  return selections.reduce((sum, s) => sum + computeEventAmount(s.event, s.teamSize), 0);
}
