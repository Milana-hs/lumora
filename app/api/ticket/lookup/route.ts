import type { NextRequest } from "next/server";
import {
  countConfirmedRegistrationsForParticipant,
  getAllConfirmedEventsForParticipant,
  getParticipantByMobileAndEmail,
  getParticipantsByQuery,
  getPassRegistrationByMobileAndEmail,
  getPassRegistrationByMobileAndName,
  getPassRegistrationsByQuery,
} from "@/lib/queries";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { ParticipantRow, PassRegistrationRow } from "@/types/db";

const PASS_TIER_LABELS: Record<PassRegistrationRow["tier"], string> = {
  loyola_student: "Loyola Student",
  other_student: "Other College Student",
  family_member: "Family Member",
  open: "Open Pass",
  group_leader: "Group Booking",
  group_member: "Group Booking",
};

/** Builds the actual ticket response once a single, specific event participant has been resolved. */
async function buildEventTicketResponse(participant: ParticipantRow) {
  const confirmedCount = await countConfirmedRegistrationsForParticipant(participant.id);
  if (confirmedCount === 0) {
    return jsonError("No confirmed (paid) registration found for this participant yet");
  }

  const events = await getAllConfirmedEventsForParticipant(participant.id);
  return jsonOk({
    kind: "event",
    participant,
    events: events.map((e) => ({ name: e.name, department: e.department })),
  });
}

/** Builds the ticket response for a Live Show Pass holder — a separate flow from event
 *  registration entirely (no team structure, no event list), but the same "show this QR at the
 *  desk" ticket experience. */
function buildPassTicketResponse(pass: PassRegistrationRow) {
  if (pass.status !== "confirmed") {
    return jsonError("No confirmed (paid) pass found for this participant yet");
  }
  return jsonOk({
    kind: "pass",
    pass: {
      id: pass.id,
      full_name: pass.full_name,
      tier_label: PASS_TIER_LABELS[pass.tier],
      relation: pass.relation,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const searchTerm = typeof body.query === "string" ? body.query.trim() : "";
    const verifyEmail = typeof body.email === "string" ? body.email.trim() : "";
    const verifyName = typeof body.name === "string" ? body.name.trim() : "";
    if (!searchTerm) {
      return jsonError("Enter your mobile number or email");
    }

    // Verification step: the first search found more than one distinct event-registration match
    // sharing this contact info, and the searcher has now supplied an email to prove which one
    // they are. Never reveals who the other matches were.
    if (verifyEmail) {
      const participant = await getParticipantByMobileAndEmail(searchTerm, verifyEmail);
      if (participant) return buildEventTicketResponse(participant);

      const pass = await getPassRegistrationByMobileAndEmail(searchTerm, verifyEmail);
      if (pass) return buildPassTicketResponse(pass);

      // Wrong/mistyped email — keep the verification box open so they can correct it, rather
      // than making them re-type the mobile number and start over.
      return jsonError(
        "No registration found with that mobile number and email together. Please check both and try again.",
        400,
        { retry_email: true, verify_field: "email" }
      );
    }

    // Same idea, but for Live Show Pass holders sharing a mobile number (common for family/group
    // bookings) — the pass form never requires an email, so most rows have none to verify against.
    // Full name is always collected, so use that instead.
    if (verifyName) {
      const pass = await getPassRegistrationByMobileAndName(searchTerm, verifyName);
      if (pass) return buildPassTicketResponse(pass);

      return jsonError(
        "No pass found with that mobile number and name together. Please check both and try again.",
        400,
        { retry_email: true, verify_field: "name" }
      );
    }

    // Event registrations (competitions, workshops, General Registration) are checked first —
    // this is the original and by far the more common ticket type.
    const matches = await getParticipantsByQuery(searchTerm);
    if (matches.length === 1) {
      return buildEventTicketResponse(matches[0]);
    }
    if (matches.length > 1) {
      // A mobile number or email is no longer unique to one person — a team can share a single
      // contact number. Never show who the other matches are; ask for an email instead.
      return jsonOk({ needs_email: true, verify_field: "email" });
    }

    // No event registration matched at all — Live Show Pass is a completely separate table with
    // its own registrants, so a pass holder searching their own mobile would otherwise always see
    // "Participant not found" even though their payment went through correctly.
    const passMatches = await getPassRegistrationsByQuery(searchTerm);
    if (passMatches.length === 1) {
      return buildPassTicketResponse(passMatches[0]);
    }
    if (passMatches.length > 1) {
      // Ask for their name, not an email — pass registrants rarely fill one in.
      return jsonOk({ needs_email: true, verify_field: "name" });
    }

    return jsonError("Participant not found");
  } catch (err) {
    console.error("Ticket lookup error:", err);
    return jsonError("Server error while looking up ticket", 500);
  }
}
