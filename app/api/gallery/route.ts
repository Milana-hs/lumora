import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { saveUploadedFile } from "@/lib/files";
import { gallerySubmitSchema } from "@/lib/validation/gallery";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { GallerySubmissionRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const image = formData.get("image");
    if (!(image instanceof File) || image.size === 0) {
      return jsonError("Select an image to submit");
    }
    if (!image.type.startsWith("image/")) {
      return jsonError("Only image files are allowed");
    }
    if (image.size > MAX_IMAGE_BYTES) {
      return jsonError("Image must be under 5MB");
    }

    const parsed = gallerySubmitSchema.safeParse({
      submitter_name: formData.get("submitter_name") ?? undefined,
      alt_text: formData.get("alt_text") ?? undefined,
    });
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid submission");
    }

    const imagePath = await saveUploadedFile(image, "gallery");
    const id = randomUUID();
    await query(
      `INSERT INTO gallery_submissions (id, submitter_name, image_path, alt_text, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [id, parsed.data.submitter_name || null, imagePath, parsed.data.alt_text]
    );

    return jsonOk({ id }, 201);
  } catch (err) {
    console.error("Gallery submit error:", err);
    return jsonError("Server error while submitting image", 500);
  }
}

// Public callers (no admin session) only ever see approved submissions; the admin
// dashboard's moderation view passes through this same endpoint but sees everything.
export async function GET() {
  const admin = await getAdminSession();

  try {
    const submissions = admin
      ? await query<GallerySubmissionRow>("SELECT * FROM gallery_submissions ORDER BY created_at DESC")
      : await query<GallerySubmissionRow>(
          "SELECT * FROM gallery_submissions WHERE status = 'approved' ORDER BY created_at DESC"
        );
    return jsonOk(submissions);
  } catch (err) {
    console.error("Fetch gallery submissions error:", err);
    return jsonError("Server error while fetching submissions", 500);
  }
}
