import { z } from "zod";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";

// `id` is a registration id: the admin dashboard's "participants" table shows one row per
// registration envelope (a participant + the events they registered for in that submission).
//
// Easebuzz confirms payment directly and /api/payment/verify is the only place that flips a
// registration's status automatically. PATCH here is a deliberate manual override for the
// exceptional case where a payment genuinely succeeded on Easebuzz's side but its verification
// callback never reached us (a webhook delivery failure, a network blip) — admin-only, and the
// admin is expected to have checked the Easebuzz dashboard for the real transaction before using it.

const patchSchema = z.object({
  status: z.enum(["confirmed", "pending", "rejected"]),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid status");

  const verifiedAt = parsed.data.status === "confirmed" ? new Date() : null;
  await query("UPDATE registrations SET status = ?, verified_at = ? WHERE id = ?", [
    parsed.data.status,
    verifiedAt,
    id,
  ]);

  return jsonOk({ id, status: parsed.data.status });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  await query("DELETE FROM registrations WHERE id = ?", [id]);
  return jsonOk({ id });
}
