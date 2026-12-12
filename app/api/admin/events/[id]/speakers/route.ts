import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { savePublicUploadedFile } from "@/lib/public-files";
import { speakerSchema } from "@/lib/validation/event";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { EventSpeakerRow } from "@/types/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const speakers = await query<EventSpeakerRow>(
    "SELECT * FROM event_speakers WHERE event_id = ? ORDER BY display_order ASC, created_at ASC",
    [id]
  );
  return jsonOk(speakers);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id: eventId } = await params;
  const formData = await request.formData();
  const parsed = speakerSchema.safeParse({
    name: formData.get("name") ?? undefined,
    bio: formData.get("bio") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid speaker data");

  const photo = formData.get("photo");
  const photoPath = photo instanceof File && photo.size > 0 ? await savePublicUploadedFile(photo, "event-speaker-photos") : null;

  const id = randomUUID();
  await query(
    "INSERT INTO event_speakers (id, event_id, name, bio, photo_path, display_order) VALUES (?, ?, ?, ?, ?, ?)",
    [id, eventId, parsed.data.name, parsed.data.bio || null, photoPath, parsed.data.display_order]
  );

  return jsonOk({ id }, 201);
}
