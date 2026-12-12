import type { NextRequest } from "next/server";
import { query, queryOne } from "@/lib/db";
import { savePublicUploadedFile, deletePublicUploadedFile } from "@/lib/public-files";
import { coordinatorSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { CoordinatorRow } from "@/types/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const formData = await request.formData();
  const parsed = coordinatorSchema.partial().safeParse({
    name: formData.get("name") ?? undefined,
    role: formData.get("role") ?? undefined,
    department: formData.get("department") ?? undefined,
    phone: formData.get("phone") ?? undefined,
    email: formData.get("email") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  // Only touch fields that were actually present in the submitted form data — a photo-only
  // upload (CoordinatorsTab's per-card file input) sends nothing else, and parsed.data would
  // otherwise coerce those absent fields into `null`/`0` (via `|| null` and zod's `.default(0)`
  // surviving `.partial()`), silently wiping the coordinator's department/phone/email/order.
  const updates: string[] = [];
  const values: unknown[] = [];
  const fieldMap: Record<string, unknown> = {
    name: parsed.data.name,
    role: parsed.data.role,
    department: parsed.data.department || null,
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    display_order: parsed.data.display_order,
  };
  for (const [key, value] of Object.entries(fieldMap)) {
    if (formData.get(key) !== null) {
      updates.push(`${key} = ?`);
      values.push(value);
    }
  }

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const existing = await queryOne<CoordinatorRow>("SELECT * FROM coordinators WHERE id = ?", [id]);
    const photoPath = await savePublicUploadedFile(photo, "coordinator-photos");
    updates.push("photo_path = ?");
    values.push(photoPath);
    if (existing) await deletePublicUploadedFile(existing.photo_path);
  }

  if (updates.length === 0) return jsonError("No fields to update");

  values.push(id);
  await query(`UPDATE coordinators SET ${updates.join(", ")} WHERE id = ?`, values);
  return jsonOk({ id });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const existing = await queryOne<CoordinatorRow>("SELECT * FROM coordinators WHERE id = ?", [id]);
  await query("DELETE FROM coordinators WHERE id = ?", [id]);
  if (existing) await deletePublicUploadedFile(existing.photo_path);
  return jsonOk({ id });
}
