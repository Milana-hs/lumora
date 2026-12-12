import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { ContactMessageRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const messages = await query<ContactMessageRow>("SELECT * FROM contact_messages ORDER BY created_at DESC");
  return jsonOk(messages);
}
