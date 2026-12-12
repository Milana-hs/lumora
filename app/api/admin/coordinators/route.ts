import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { savePublicUploadedFile } from "@/lib/public-files";
import { coordinatorSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { CoordinatorRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const coordinators = await query<CoordinatorRow>(
    "SELECT * FROM coordinators ORDER BY display_order ASC, name ASC"
  );
  return jsonOk(coordinators);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const formData = await request.formData();
  const parsed = coordinatorSchema.safeParse({
    name: formData.get("name") ?? undefined,
    role: formData.get("role") ?? undefined,
    department: formData.get("department") ?? undefined,
    phone: formData.get("phone") ?? undefined,
    email: formData.get("email") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid coordinator data");

  const photo = formData.get("photo");
  const photoPath =
    photo instanceof File && photo.size > 0 ? await savePublicUploadedFile(photo, "coordinator-photos") : null;

  const id = randomUUID();
  await query(
    `INSERT INTO coordinators (id, name, role, department, phone, email, photo_path, display_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      parsed.data.name,
      parsed.data.role,
      parsed.data.department || null,
      parsed.data.phone || null,
      parsed.data.email || null,
      photoPath,
      parsed.data.display_order,
    ]
  );

  return jsonOk({ id }, 201);
}
