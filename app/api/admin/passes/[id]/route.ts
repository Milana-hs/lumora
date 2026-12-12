import type { NextRequest } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";

const patchSchema = z.object({ status: z.enum(["pending", "confirmed", "rejected"]) });

// Manual override — used to confirm an Open pass after an admin has checked the uploaded ID
// proof (there's no automated government ID verification wired in; see AGENTS.md pass notes).
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  await query("UPDATE pass_registrations SET status = ? WHERE id = ?", [parsed.data.status, id]);
  return jsonOk({ id });
}
