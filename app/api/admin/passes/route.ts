import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { PassRegistrationRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const passes = await query<PassRegistrationRow>("SELECT * FROM pass_registrations ORDER BY created_at DESC");
  return jsonOk(passes);
}
