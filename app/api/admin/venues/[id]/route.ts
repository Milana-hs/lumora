import type { NextRequest } from "next/server";
import { query, queryOne } from "@/lib/db";
import { savePublicUploadedFile, deletePublicUploadedFile } from "@/lib/public-files";
import { venueSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { VenueRow } from "@/types/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const formData = await request.formData();
  const parsed = venueSchema.partial().safeParse({
    name: formData.get("name") ?? undefined,
    description: formData.get("description") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  const updates: string[] = [];
  const values: unknown[] = [];

  if (parsed.data.name !== undefined) {
    updates.push("name = ?");
    values.push(parsed.data.name);
  }
  if (parsed.data.description !== undefined) {
    updates.push("description = ?");
    values.push(parsed.data.description || null);
  }
  if (parsed.data.display_order !== undefined) {
    updates.push("display_order = ?");
    values.push(parsed.data.display_order);
  }

  const image = formData.get("image");
  if (image instanceof File && image.size > 0) {
    const existing = await queryOne<VenueRow>("SELECT * FROM venues WHERE id = ?", [id]);
    const imagePath = await savePublicUploadedFile(image, "venue-images");
    updates.push("image_path = ?");
    values.push(imagePath);
    if (existing) await deletePublicUploadedFile(existing.image_path);
  }

  if (updates.length === 0) return jsonError("No fields to update");

  values.push(id);
  await query(`UPDATE venues SET ${updates.join(", ")} WHERE id = ?`, values);
  return jsonOk({ id });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const existing = await queryOne<VenueRow>("SELECT * FROM venues WHERE id = ?", [id]);
  await query("DELETE FROM venues WHERE id = ?", [id]);
  if (existing) await deletePublicUploadedFile(existing.image_path);
  return jsonOk({ id });
}
