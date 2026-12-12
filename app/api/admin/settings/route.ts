import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { setSetting } from "@/lib/settings";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const rows = await query<{ setting_key: string; setting_value: string | null }>(
    "SELECT setting_key, setting_value FROM site_settings"
  );
  return jsonOk(Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value])));
}

export async function PATCH(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const body = await request.json();
  if (typeof body.key !== "string" || !body.key.trim() || typeof body.value !== "string") {
    return jsonError("key and value are required");
  }

  await setSetting(body.key.trim(), body.value);
  return jsonOk({ key: body.key.trim() });
}
