import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  await query("DELETE FROM contact_messages WHERE id = ?", [id]);
  return jsonOk({ id });
}
