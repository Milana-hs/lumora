import type { NextRequest } from "next/server";
import { queryOne } from "@/lib/db";
import { readUploadedFile } from "@/lib/files";
import { getAdminSession } from "@/lib/auth/session";
import type { GallerySubmissionRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const submission = await queryOne<GallerySubmissionRow>(
    "SELECT * FROM gallery_submissions WHERE id = ?",
    [id]
  );
  if (!submission) {
    return new Response("Not found", { status: 404 });
  }

  if (submission.status !== "approved") {
    const admin = await getAdminSession();
    if (!admin) return new Response("Unauthorized", { status: 401 });
  }

  const file = await readUploadedFile(submission.image_path);
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.buffer), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": submission.status === "approved" ? "public, max-age=3600" : "no-store",
    },
  });
}
