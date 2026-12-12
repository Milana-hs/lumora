import { randomUUID } from "node:crypto";
import { findParticipantByNameAndContact } from "@/lib/queries";

export interface PersonDetails {
  full_name: string;
  college_name: string;
  college_email?: string;
  mobile_number: string;
}

export interface ResolvedParticipant {
  id: string;
  isNew: boolean;
  details: PersonDetails;
}

/**
 * Resolves a person (a registration leader, a team member, or a manually-added participant) to a
 * participant id, reusing an existing participant row if one already matches their name + email/
 * mobile, and reusing a request-scoped cache so the same person mentioned twice in one submission
 * (e.g. shared across two team events) resolves to a single participant instead of being inserted
 * twice.
 *
 * Matching includes the name deliberately: contact info is no longer unique to one person (a team
 * can share a single phone/email), so two different names sharing a mobile number must still
 * become two different participants, each with their own ticket — while the same person
 * registering again, any number of times, correctly reuses their one existing record.
 *
 * Shared between /api/register (public checkout) and /api/admin/participants/manual (admin
 * walk-in/manual entry) so both paths dedupe identically.
 */
export async function resolveParticipant(
  person: PersonDetails,
  cache: Map<string, ResolvedParticipant>
): Promise<ResolvedParticipant> {
  const nameKey = person.full_name.trim().toLowerCase();
  const cacheKey = `${nameKey}|${person.mobile_number.trim()}|${person.college_email?.trim().toLowerCase() ?? ""}`;

  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const existing = await findParticipantByNameAndContact(person.full_name, person.college_email, person.mobile_number);
  const resolved: ResolvedParticipant = existing
    ? { id: existing.id, isNew: false, details: person }
    : { id: randomUUID(), isNew: true, details: person };

  cache.set(cacheKey, resolved);
  return resolved;
}
