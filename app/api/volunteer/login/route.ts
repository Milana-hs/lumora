import type { NextRequest } from "next/server";
import { queryOne } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createVolunteerSession } from "@/lib/auth/session";
import { volunteerLoginSchema } from "@/lib/validation/volunteer";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { VolunteerRow } from "@/types/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = volunteerLoginSchema.safeParse(body);
    if (!parsed.success) return jsonError("Name and password are required");

    const volunteer = await queryOne<VolunteerRow>(
      "SELECT * FROM volunteers WHERE name = ? AND is_active = 1",
      [parsed.data.name]
    );
    if (!volunteer) return jsonError("Invalid credentials or volunteer not found", 401);

    const valid = await verifyPassword(parsed.data.password, volunteer.password_hash);
    if (!valid) return jsonError("Invalid credentials or volunteer not found", 401);

    await createVolunteerSession({ id: volunteer.id, name: volunteer.name });
    return jsonOk({ id: volunteer.id, name: volunteer.name });
  } catch (err) {
    console.error("Volunteer login error:", err);
    return jsonError("Server error during login", 500);
  }
}
