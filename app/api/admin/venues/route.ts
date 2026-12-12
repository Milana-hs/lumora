import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { savePublicUploadedFile } from "@/lib/public-files";
import { venueSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { VenueRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const venues = await query<VenueRow>("SELECT * FROM venues ORDER BY display_order ASC, name ASC");
  return jsonOk(venues);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const formData = await request.formData();
  const parsed = venueSchema.safeParse({
    name: formData.get("name") ?? undefined,
    description: formData.get("description") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid venue data");

  const image = formData.get("image");
  const imagePath =
    image instanceof File && image.size > 0 ? await savePublicUploadedFile(image, "venue-images") : null;

  const id = randomUUID();
  await query(
    "INSERT INTO venues (id, name, description, image_path, display_order) VALUES (?, ?, ?, ?, ?)",
    [id, parsed.data.name, parsed.data.description || null, imagePath, parsed.data.display_order]
  );

  return jsonOk({ id }, 201);
}
