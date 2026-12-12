import type { NextRequest } from "next/server";
import { query, queryOne, withTransaction } from "@/lib/db";
import { savePublicUploadedFile, deletePublicUploadedFile } from "@/lib/public-files";
import { departmentSchema } from "@/lib/validation/site-content";
import { slugify } from "@/lib/slug";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { DepartmentRow } from "@/types/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const formData = await request.formData();
  const parsed = departmentSchema.partial().safeParse({
    name: formData.get("name") ?? undefined,
    description: formData.get("description") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  const updates: string[] = [];
  const values: unknown[] = [];

  // events.department is a free-text copy of the name, not a foreign key (events are grouped
  // by department name in several places — /register, /departments/[slug], the admin Events
  // tab). Renaming here without cascading would silently orphan every event under the old name.
  let previousName: string | null = null;
  if (parsed.data.name !== undefined) {
    const existingDept = await queryOne<DepartmentRow>("SELECT name FROM departments WHERE id = ?", [id]);
    previousName = existingDept?.name ?? null;
    updates.push("name = ?", "slug = ?");
    values.push(parsed.data.name, slugify(parsed.data.name));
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
    const existing = await queryOne<DepartmentRow>("SELECT * FROM departments WHERE id = ?", [id]);
    const imagePath = await savePublicUploadedFile(image, "department-images");
    updates.push("image_path = ?");
    values.push(imagePath);
    if (existing) await deletePublicUploadedFile(existing.image_path);
  }

  if (updates.length === 0) return jsonError("No fields to update");

  values.push(id);
  if (previousName !== null && parsed.data.name && previousName !== parsed.data.name) {
    await withTransaction(async (conn) => {
      await conn.query(`UPDATE departments SET ${updates.join(", ")} WHERE id = ?`, values);
      await conn.query("UPDATE events SET department = ? WHERE department = ?", [parsed.data.name, previousName]);
    });
  } else {
    await query(`UPDATE departments SET ${updates.join(", ")} WHERE id = ?`, values);
  }

  return jsonOk({ id });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const existing = await queryOne<DepartmentRow>("SELECT * FROM departments WHERE id = ?", [id]);
  await query("DELETE FROM departments WHERE id = ?", [id]);
  if (existing) await deletePublicUploadedFile(existing.image_path);
  return jsonOk({ id });
}
