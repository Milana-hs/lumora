import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { announcementSchema } from "@/lib/validation/site-content";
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
  const parsed = announcementSchema.partial().safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  const entries = Object.entries(parsed.data).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return jsonError("No fields to update");

  const updates = entries.map(([key]) => `${key} = ?`);
  const values = entries.map(([key, value]) => (key === "is_active" ? (value ? 1 : 0) : value));
  values.push(id);

  await query(`UPDATE announcements SET ${updates.join(", ")} WHERE id = ?`, values);
  return jsonOk({ id });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  await query("DELETE FROM announcements WHERE id = ?", [id]);
  return jsonOk({ id });
}
