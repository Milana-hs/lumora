import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { eventUpdateSchema } from "@/lib/validation/event";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";

const BOOLEAN_FIELDS = new Set(["is_team_event", "is_registrable", "is_featured"]);

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const body = await request.json();
  const parsed = eventUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  const entries = Object.entries(parsed.data).filter(([, value]) => value !== undefined);
  if (entries.length === 0) return jsonError("No fields to update");

  const updates = entries.map(([key]) => `${key} = ?`);
  const values = entries.map(([key, value]) =>
    BOOLEAN_FIELDS.has(key) ? (value ? 1 : 0) : value
  );
  values.push(id);

  await query(`UPDATE events SET ${updates.join(", ")} WHERE id = ?`, values);
  return jsonOk({ id });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  try {
    await query("DELETE FROM events WHERE id = ?", [id]);
  } catch (err) {
    const mysqlErr = err as { code?: string };
    if (mysqlErr.code === "ER_ROW_IS_REFERENCED_2" || mysqlErr.code === "ER_ROW_IS_REFERENCED") {
      return jsonError("Cannot delete an event that already has registrations. Mark it as not registrable instead.");
    }
    throw err;
  }
  return jsonOk({ id });
}
