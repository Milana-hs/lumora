import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getVolunteerSession } from "@/lib/auth/session";
import type { RegistrationEventRow, RegistrationRow } from "@/types/db";

const markSchema = z.object({
  registration_event_id: z.string().uuid(),
  marked_via: z.enum(["search", "qr_scan"]).default("search"),
});

export async function POST(request: NextRequest) {
  const volunteer = await getVolunteerSession();
  if (!volunteer) return jsonError("Unauthorized", 401);

  const body = await request.json();
  const parsed = markSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid attendance request");

  const registrationEvent = await queryOne<RegistrationEventRow>(
    "SELECT * FROM registration_events WHERE id = ?",
    [parsed.data.registration_event_id]
  );
  if (!registrationEvent) return jsonError("Registration not found", 404);

  const registration = await queryOne<RegistrationRow>(
    "SELECT * FROM registrations WHERE id = ?",
    [registrationEvent.registration_id]
  );
  if (!registration || registration.status !== "confirmed") {
    return jsonError("Participant not found or payment not verified", 404);
  }

  try {
    const id = randomUUID();
    await query(
      "INSERT INTO attendance (id, registration_event_id, volunteer_id, marked_via) VALUES (?, ?, ?, ?)",
      [id, parsed.data.registration_event_id, volunteer.id, parsed.data.marked_via]
    );
    return jsonOk({ id }, 201);
  } catch (err) {
    const mysqlErr = err as { code?: string };
    if (mysqlErr.code === "ER_DUP_ENTRY") {
      return jsonError("Attendance already marked for this participant/event", 409);
    }
    throw err;
  }
}
