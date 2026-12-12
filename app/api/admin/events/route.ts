import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { eventCreateSchema } from "@/lib/validation/event";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { EventRow } from "@/types/db";

const BOOLEAN_FIELDS = new Set(["is_team_event", "is_registrable", "is_featured"]);

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  // confirmed_count lets the admin panel show fill level against capacity (e.g. "15 / 20") right
  // in the events table, rather than needing to cross-check the Participants list or Analytics
  // separately to see how close an event is to closing.
  const events = await query<EventRow & { confirmed_count: number }>(
    `SELECT e.*,
       (SELECT COUNT(*) FROM registration_events re
        JOIN registrations r ON r.id = re.registration_id
        WHERE re.event_id = e.id AND r.status = 'confirmed') AS confirmed_count
     FROM events e
     ORDER BY e.department ASC, e.name ASC`
  );
  return jsonOk(events);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const body = await request.json();
  const parsed = eventCreateSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid event data");

  const id = randomUUID();
  // Insert every validated field that was actually provided, the same way PATCH already
  // builds its UPDATE — the previous hardcoded column list silently dropped rules, prizes,
  // event_day, contact_*, and is_featured even though the schema validated them.
  const entries = Object.entries(parsed.data).filter(([, value]) => value !== undefined);
  const columns = ["id", ...entries.map(([key]) => key)];
  const placeholders = columns.map(() => "?").join(", ");
  const values = [id, ...entries.map(([key, value]) => (BOOLEAN_FIELDS.has(key) ? (value ? 1 : 0) : value))];

  await query(`INSERT INTO events (${columns.join(", ")}) VALUES (${placeholders})`, values);

  return jsonOk({ id }, 201);
}
