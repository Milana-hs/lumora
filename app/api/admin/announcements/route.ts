import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { announcementSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { AnnouncementRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const announcements = await query<AnnouncementRow>("SELECT * FROM announcements ORDER BY created_at DESC");
  return jsonOk(announcements);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const body = await request.json();
  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid announcement data");

  const id = randomUUID();
  await query("INSERT INTO announcements (id, title, body, is_active) VALUES (?, ?, ?, ?)", [
    id,
    parsed.data.title,
    parsed.data.body,
    parsed.data.is_active ? 1 : 0,
  ]);

  return jsonOk({ id }, 201);
}
