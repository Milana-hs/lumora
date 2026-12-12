import type { NextRequest } from "next/server";
import { query, queryOne } from "@/lib/db";
import { savePublicUploadedFile, deletePublicUploadedFile } from "@/lib/public-files";
import { speakerSchema } from "@/lib/validation/event";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { EventSpeakerRow } from "@/types/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; speakerId: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { speakerId } = await params;
  const formData = await request.formData();
  const parsed = speakerSchema.partial().safeParse({
    name: formData.get("name") ?? undefined,
    bio: formData.get("bio") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  const updates: string[] = [];
  const values: unknown[] = [];
  const fieldMap: Record<string, unknown> = {
    name: parsed.data.name,
    bio: parsed.data.bio || null,
    display_order: parsed.data.display_order,
  };
  for (const [key, value] of Object.entries(fieldMap)) {
    if (value !== undefined) {
      updates.push(`${key} = ?`);
      values.push(value);
    }
  }

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const existing = await queryOne<EventSpeakerRow>("SELECT * FROM event_speakers WHERE id = ?", [speakerId]);
    const photoPath = await savePublicUploadedFile(photo, "event-speaker-photos");
    updates.push("photo_path = ?");
    values.push(photoPath);
    if (existing) await deletePublicUploadedFile(existing.photo_path);
  }

  if (updates.length === 0) return jsonError("No fields to update");

  values.push(speakerId);
  await query(`UPDATE event_speakers SET ${updates.join(", ")} WHERE id = ?`, values);
  return jsonOk({ id: speakerId });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; speakerId: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { speakerId } = await params;
  const existing = await queryOne<EventSpeakerRow>("SELECT * FROM event_speakers WHERE id = ?", [speakerId]);
  await query("DELETE FROM event_speakers WHERE id = ?", [speakerId]);
  if (existing) await deletePublicUploadedFile(existing.photo_path);
  return jsonOk({ id: speakerId });
}
