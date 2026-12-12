import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { savePublicUploadedFile } from "@/lib/public-files";
import { departmentSchema } from "@/lib/validation/site-content";
import { slugify } from "@/lib/slug";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { DepartmentRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const departments = await query<DepartmentRow>(
    "SELECT * FROM departments ORDER BY display_order ASC, name ASC"
  );
  return jsonOk(departments);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const formData = await request.formData();
  const parsed = departmentSchema.safeParse({
    name: formData.get("name") ?? undefined,
    description: formData.get("description") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid department data");

  const image = formData.get("image");
  const imagePath =
    image instanceof File && image.size > 0 ? await savePublicUploadedFile(image, "department-images") : null;

  const id = randomUUID();
  const slug = slugify(parsed.data.name);

  try {
    await query(
      "INSERT INTO departments (id, name, slug, description, image_path, display_order) VALUES (?, ?, ?, ?, ?, ?)",
      [id, parsed.data.name, slug, parsed.data.description || null, imagePath, parsed.data.display_order]
    );
  } catch (err) {
    const mysqlErr = err as { code?: string };
    if (mysqlErr.code === "ER_DUP_ENTRY") return jsonError("A department with that name already exists");
    throw err;
  }

  return jsonOk({ id, slug }, 201);
}
