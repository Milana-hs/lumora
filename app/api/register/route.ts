import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { registrationSchema } from "@/lib/validation/registration";
import { jsonError, jsonOk } from "@/lib/api-response";
import { countActiveRegistrationsForEvent, hasActiveRegistrationOnTrack, hasConfirmedRegistrationForEvent } from "@/lib/queries";
import { computeCumulativeAmount } from "@/lib/pricing";
import { initiateEasebuzzPayment } from "@/lib/easebuzz";
import { resolveParticipant, type ResolvedParticipant } from "@/lib/participant-resolution";
import type { EventRow } from "@/types/db";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders });
}

/**
 * The domain Easebuzz redirects back to after payment. Pinned to SITE_URL rather than trusting
 * the incoming request's Host header — an unpinned origin would let a spoofed or unexpected Host
 * header redirect a paying user (and their txnid) to the wrong, or an attacker-controlled, domain.
 * Falls back to the request's own origin only when SITE_URL isn't configured (e.g. local dev).
 */
function getSiteOrigin(request: NextRequest): string {
  const configured = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  return configured || request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return jsonError("Invalid request body");

    const parsed = registrationSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid registration data");
    }
    const data = parsed.data;

    // Competition/Workshop registration and General Registration are mutually exclusive per person.
    if (await hasActiveRegistrationOnTrack(data.full_name, data.college_email?.trim().toLowerCase(), data.mobile_number.trim(), "general")) {
      return jsonError(
        "This mobile number (or email) is already used for General Registration. General Registration and competition registration can't both be used by the same person."
      );
    }

    // Validate selected events exist, are open for registration, and (for team events) have
    // sane team info + haven't hit their capacity cap.
    const eventIds = [...new Set(data.events.map((e) => e.event_id))];
    const placeholders = eventIds.map(() => "?").join(",");
    const eventRows = await query<EventRow>(
      `SELECT * FROM events WHERE id IN (${placeholders})`,
      eventIds
    );
    const eventsById = new Map(eventRows.map((e) => [e.id, e]));

    const teamSizeByEventId = new Map<string, number>();

    for (const selection of data.events) {
      const event = eventsById.get(selection.event_id);
      if (!event) return jsonError(`Selected event not found: ${selection.event_id}`);
      if (!event.is_registrable) return jsonError(`"${event.name}" is not open for registration`);
      if (event.registration_track !== "competition") {
        return jsonError(`"${event.name}" is part of General Registration, not this flow`);
      }

      const teamSize = 1 + (selection.team_members?.length ?? 0);
      teamSizeByEventId.set(event.id, teamSize);

      if (event.is_team_event) {
        if (!selection.team_name) {
          return jsonError(`Team name is required for "${event.name}"`);
        }
        if (event.min_team_size && teamSize < event.min_team_size) {
          return jsonError(
            `"${event.name}" requires at least ${event.min_team_size} team members (including you)`
          );
        }
        if (event.max_team_size && teamSize > event.max_team_size) {
          return jsonError(
            `"${event.name}" allows at most ${event.max_team_size} team members (including you)`
          );
        }
      }

      if (event.capacity != null) {
        const activeCount = await countActiveRegistrationsForEvent(event.id);
        if (activeCount >= event.capacity) {
          return jsonError(`"${event.name}" is full (limited to ${event.capacity} participants)`);
        }
      }

      // A payment that appears to fail (timeout, back-button, a reopened abandoned tab) shouldn't
      // let the same person submit — and pay for — the same event again once they're already
      // confirmed on it. This was silently allowed before, and repeated retries after a slow or
      // flaky payment resulted in the same person being charged multiple times for one event.
      if (await hasConfirmedRegistrationForEvent(data.full_name, data.college_email, data.mobile_number, event.id)) {
        return jsonError(`You're already registered and confirmed for "${event.name}".`);
      }
    }

    // Cumulative payment: per-team events charge a flat fee once; per-person events (even
    // when they're a "team" event, e.g. Best Management Team) multiply by team size.
    const totalAmount = computeCumulativeAmount(
      data.events.map((selection) => ({
        event: eventsById.get(selection.event_id)!,
        teamSize: teamSizeByEventId.get(selection.event_id) ?? 1,
      }))
    );

    if (totalAmount <= 0) {
      return jsonError("Selected events don't have a payable registration fee configured yet");
    }

    // Every person involved — the registering leader and every team member — becomes a real
    // participant, found-or-created by their own email/mobile, so each of them can individually
    // look up and download their own ticket later (not just the leader who pays).
    const participantCache = new Map<string, ResolvedParticipant>();
    const leader = await resolveParticipant(
      {
        full_name: data.full_name,
        college_name: data.college_name,
        college_email: data.college_email,
        mobile_number: data.mobile_number,
      },
      participantCache
    );

    const membersByEventId = new Map<string, ResolvedParticipant[]>();
    for (const selection of data.events) {
      // A team member can resolve to the same participant as the leader (identical name +
      // contact), or the same person can appear twice in one member list by mistake — either way
      // registration_event_members has one row per (event, participant), so dedupe here rather
      // than let a second insert for the same pair fail.
      const seenIds = new Set<string>([leader.id]);
      const members: ResolvedParticipant[] = [];
      for (const member of selection.team_members ?? []) {
        const resolved = await resolveParticipant(member, participantCache);
        if (seenIds.has(resolved.id)) continue;
        seenIds.add(resolved.id);
        members.push(resolved);
      }
      membersByEventId.set(selection.event_id, members);
    }

    const registrationId = randomUUID();
    const txnid = `LUMORA${Date.now()}${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;

    try {
      await withTransaction(async (conn) => {
        const insertedParticipantIds = new Set<string>();
        for (const resolved of participantCache.values()) {
          if (!resolved.isNew || insertedParticipantIds.has(resolved.id)) continue;
          insertedParticipantIds.add(resolved.id);
          await conn.query(
            `INSERT INTO participants (id, full_name, college_name, college_email, mobile_number)
             VALUES (?, ?, ?, ?, ?)`,
            [
              resolved.id,
              resolved.details.full_name,
              resolved.details.college_name,
              resolved.details.college_email ?? null,
              resolved.details.mobile_number,
            ]
          );
        }

        await conn.query(
          `INSERT INTO registrations (id, participant_id, transaction_id, amount, agree_terms, status)
           VALUES (?, ?, ?, ?, ?, 'pending')`,
          [registrationId, leader.id, txnid, totalAmount, data.agree_terms ? 1 : 0]
        );

        for (const selection of data.events) {
          const registrationEventId = randomUUID();
          await conn.query(
            `INSERT INTO registration_events (id, registration_id, event_id, team_name, instrument_type)
             VALUES (?, ?, ?, ?, ?)`,
            [registrationEventId, registrationId, selection.event_id, selection.team_name || null, selection.instrument_type || null]
          );

          await conn.query(
            `INSERT INTO registration_event_members (id, registration_event_id, participant_id, is_leader)
             VALUES (?, ?, ?, 1)`,
            [randomUUID(), registrationEventId, leader.id]
          );

          for (const member of membersByEventId.get(selection.event_id) ?? []) {
            await conn.query(
              `INSERT INTO registration_event_members (id, registration_event_id, participant_id, is_leader)
               VALUES (?, ?, ?, 0)`,
              [randomUUID(), registrationEventId, member.id]
            );
          }
        }
      });
    } catch (err) {
      const mysqlErr = err as { code?: string };
      if (mysqlErr.code === "ER_DUP_ENTRY") {
        return jsonError("Duplicate registration detected (an email or mobile number is already in use)");
      }
      throw err;
    }

    // Registration is now "pending" in the DB. Hand off to Easebuzz for payment; the success/
    // failure redirect pages call /api/payment/verify, which is the only place that ever
    // flips status to "confirmed" (based on Easebuzz's own record of the transaction, not on
    // whatever the redirect URL claims).
    const origin = getSiteOrigin(request);
    try {
      // Easebuzz's own API requires an email string for the transaction record even though we no
      // longer require one from the registrant — synthesize a placeholder from their mobile number
      // when they didn't give one. This is never stored against the participant and never shown to
      // anyone; it exists solely to satisfy the gateway's own required field.
      const paymentEmail = data.college_email ?? `${data.mobile_number.replace(/\D/g, "")}@no-email.lumora`;
      const paymentUrl = await initiateEasebuzzPayment({
        txnid,
        amount: totalAmount,
        firstname: data.full_name,
        email: paymentEmail,
        phone: data.mobile_number,
        productinfo: "LUMORA 2026 Registration",
        successUrl: `${origin}/payment-success?txnid=${encodeURIComponent(txnid)}`,
        failureUrl: `${origin}/payment-failure?txnid=${encodeURIComponent(txnid)}`,
      });

      return jsonOk({ registration_id: registrationId, payment_url: paymentUrl }, 201);
    } catch (err) {
      console.error("Easebuzz initiation error:", err);
      await query("UPDATE registrations SET status = 'rejected' WHERE id = ?", [registrationId]);
      return jsonError("Could not start the payment. Please try again in a moment.", 502);
    }
  } catch (err) {
    console.error("Registration error:", err);
    return jsonError("Server error while processing registration", 500);
  }
}
