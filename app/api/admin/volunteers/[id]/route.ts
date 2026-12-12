import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { volunteerUpdateSchema } from "@/lib/validation/volunteer";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const body = await request.json();
  const parsed = volunteerUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  const updates: string[] = [];
  const values: unknown[] = [];

  if (parsed.data.name !== undefined) {
    updates.push("name = ?");
    values.push(parsed.data.name);
  }
  if (parsed.data.password !== undefined) {
    updates.push("password_hash = ?");
    values.push(await hashPassword(parsed.data.password));
  }
  if (parsed.data.is_active !== undefined) {
    updates.push("is_active = ?");
    values.push(parsed.data.is_active ? 1 : 0);
  }

  if (updates.length === 0) return jsonError("No fields to update");

  values.push(id);
  await query(`UPDATE volunteers SET ${updates.join(", ")} WHERE id = ?`, values);

  return jsonOk({ id });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  await query("DELETE FROM volunteers WHERE id = ?", [id]);
  return jsonOk({ id });
}
