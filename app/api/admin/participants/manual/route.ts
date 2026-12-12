import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { NextRequest } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import { optionalEmailSchema, phoneSchema } from "@/lib/validation/shared";
import { resolveParticipant, type ResolvedParticipant } from "@/lib/participant-resolution";
import { computeEventAmount } from "@/lib/pricing";
import type { EventRow } from "@/types/db";

const teamMemberSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  college_name: z.string().trim().min(2).max(255),
  college_email: optionalEmailSchema,
  mobile_number: phoneSchema,
});

const manualAddSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  college_name: z.string().trim().min(2).max(255),
  college_email: optionalEmailSchema,
  mobile_number: phoneSchema,
  event_id: z.string().trim().min(1).max(36),
  team_name: z.string().trim().max(150).optional(),
  team_members: z.array(teamMemberSchema).max(30).optional(),
  amount: z.coerce.number().int().nonnegative().optional(),
  status: z.enum(["confirmed", "pending"]).default("confirmed"),
});

/**
 * Admin-only: record a registration directly, bypassing Easebuzz entirely — for a walk-in, a cash
 * payment taken outside the site, or fixing someone whose online payment genuinely went through
 * but never reached us (checked separately against the gateway before using this). Reuses the same
 * name+contact participant resolution as the public flow, so a manually-added person who later
 * self-registers (or vice versa) is recognized as the same person, not duplicated.
 */
export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  try {
    const body = await request.json().catch(() => null);
    if (!body) return jsonError("Invalid request body");

    const parsed = manualAddSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input");
    const data = parsed.data;

    const eventRows = await query<EventRow>("SELECT * FROM events WHERE id = ?", [data.event_id]);
    const event = eventRows[0];
    if (!event) return jsonError("Event not found");

    const teamSize = 1 + (data.team_members?.length ?? 0);
    if (event.is_team_event) {
      if (!data.team_name) return jsonError(`Team name is required for "${event.name}"`);
      if (event.min_team_size && teamSize < event.min_team_size) {
        return jsonError(`"${event.name}" requires at least ${event.min_team_size} team members (including the leader)`);
      }
      if (event.max_team_size && teamSize > event.max_team_size) {
        return jsonError(`"${event.name}" allows at most ${event.max_team_size} team members (including the leader)`);
      }
    }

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

    const seenIds = new Set<string>([leader.id]);
    const members: ResolvedParticipant[] = [];
    for (const member of data.team_members ?? []) {
      const resolved = await resolveParticipant(member, participantCache);
      if (seenIds.has(resolved.id)) continue;
      seenIds.add(resolved.id);
      members.push(resolved);
    }

    const amount = data.amount ?? computeEventAmount(event, teamSize);
    const registrationId = randomUUID();
    const txnid = `MANUAL${Date.now()}${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
    const verifiedAt = data.status === "confirmed" ? new Date() : null;

    await withTransaction(async (conn) => {
      const insertedIds = new Set<string>();
      for (const resolved of participantCache.values()) {
        if (!resolved.isNew || insertedIds.has(resolved.id)) continue;
        insertedIds.add(resolved.id);
        await conn.query(
          `INSERT INTO participants (id, full_name, college_name, college_email, mobile_number)
           VALUES (?, ?, ?, ?, ?)`,
          [resolved.id, resolved.details.full_name, resolved.details.college_name, resolved.details.college_email ?? null, resolved.details.mobile_number]
        );
      }

      await conn.query(
        `INSERT INTO registrations (id, participant_id, transaction_id, amount, agree_terms, status, verified_at)
         VALUES (?, ?, ?, ?, 1, ?, ?)`,
        [registrationId, leader.id, txnid, amount, data.status, verifiedAt]
      );

      const registrationEventId = randomUUID();
      await conn.query(
        `INSERT INTO registration_events (id, registration_id, event_id, team_name)
         VALUES (?, ?, ?, ?)`,
        [registrationEventId, registrationId, event.id, data.team_name || null]
      );
      await conn.query(
        `INSERT INTO registration_event_members (id, registration_event_id, participant_id, is_leader)
         VALUES (?, ?, ?, 1)`,
        [randomUUID(), registrationEventId, leader.id]
      );
      for (const member of members) {
        await conn.query(
          `INSERT INTO registration_event_members (id, registration_event_id, participant_id, is_leader)
           VALUES (?, ?, ?, 0)`,
          [randomUUID(), registrationEventId, member.id]
        );
      }
    });

    return jsonOk({ registration_id: registrationId }, 201);
  } catch (err) {
    console.error("Manual participant add error:", err);
    return jsonError("Server error while adding participant", 500);
  }
}
