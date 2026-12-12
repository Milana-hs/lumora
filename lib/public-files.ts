import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// Public marketing assets (sponsor logos, coordinator photos, department/venue
// images) live under public/uploads and are served directly by Next as static
// files — unlike lib/files.ts's private uploads/ dir, these are meant to be public.

export type PublicUploadSubdir =
  | "sponsor-logos"
  | "coordinator-photos"
  | "department-images"
  | "venue-images"
  | "event-speaker-photos"
  | "site-images";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"]);

function publicUploadsRoot(): string {
  return path.resolve(process.cwd(), "public", "uploads");
}

function safeExtension(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext) ? ext : "";
}

/** Saves an uploaded File under public/uploads/<subdir>/<uuid>.<ext> and returns a directly-usable /uploads/... URL. */
export async function savePublicUploadedFile(file: File, subdir: PublicUploadSubdir): Promise<string> {
  const dir = path.join(publicUploadsRoot(), subdir);
  await mkdir(dir, { recursive: true });

  const ext = safeExtension(file.name);
  const fileName = `${randomUUID()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, fileName), buffer);

  return `/uploads/${subdir}/${fileName}`;
}

/** Deletes a previously stored public file by its DB-stored /uploads/... URL path. */
export async function deletePublicUploadedFile(urlPath: string | null): Promise<void> {
  if (!urlPath) return;
  const root = publicUploadsRoot();
  const relative = urlPath.replace(/^\/uploads\//, "");
  const resolved = path.resolve(root, relative);

  if (!resolved.startsWith(root + path.sep)) return;

  try {
    await unlink(resolved);
  } catch {
    // Already gone; nothing to do.
  }
}
