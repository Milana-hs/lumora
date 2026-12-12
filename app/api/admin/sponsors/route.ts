import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { SponsorRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const sponsors = await query<SponsorRow>("SELECT * FROM sponsors ORDER BY created_at DESC");
  return jsonOk(sponsors);
}
