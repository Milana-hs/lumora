import type { NextRequest } from "next/server";
import { savePublicUploadedFile } from "@/lib/public-files";
import { getSetting, setSetting } from "@/lib/settings";
import { deletePublicUploadedFile } from "@/lib/public-files";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";

const ALLOWED_KEYS = new Set(["homepage_brochure_image", "live_show_guest_photo"]);

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const formData = await request.formData();
  const key = formData.get("key");
  const image = formData.get("image");

  if (typeof key !== "string" || !ALLOWED_KEYS.has(key)) return jsonError("Unknown setting key");
  if (!(image instanceof File) || image.size === 0) return jsonError("An image file is required");

  const previous = await getSetting(key, "");
  const path = await savePublicUploadedFile(image, "site-images");
  await setSetting(key, path);

  // Only clean up files this route itself uploaded — the seeded default lives in public/assets,
  // not public/uploads, so it isn't touched here.
  if (previous.startsWith("/uploads/")) await deletePublicUploadedFile(previous);

  return jsonOk({ key, path });
}
