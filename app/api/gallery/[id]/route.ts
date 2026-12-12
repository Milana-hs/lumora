import type { NextRequest } from "next/server";
import { query, queryOne } from "@/lib/db";
import { deleteUploadedFile } from "@/lib/files";
import { galleryStatusSchema } from "@/lib/validation/gallery";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { GallerySubmissionRow } from "@/types/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const body = await request.json();
  const parsed = galleryStatusSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid status");
  }

  await query("UPDATE gallery_submissions SET status = ? WHERE id = ?", [parsed.data.status, id]);
  return jsonOk({ id, status: parsed.data.status });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const submission = await queryOne<GallerySubmissionRow>(
    "SELECT * FROM gallery_submissions WHERE id = ?",
    [id]
  );
  if (!submission) return jsonError("Submission not found", 404);

  await query("DELETE FROM gallery_submissions WHERE id = ?", [id]);
  await deleteUploadedFile(submission.image_path);

  return jsonOk({ id });
}
