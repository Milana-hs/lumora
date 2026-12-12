import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export type UploadSubdir = "gallery" | "id-proofs";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
};

function uploadsRoot(): string {
  return path.resolve(process.cwd(), process.env.UPLOADS_DIR ?? "./uploads");
}

function safeExtension(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  return ext in MIME_TYPES ? ext : "";
}

/** Saves an uploaded File under uploads/<subdir>/<uuid>.<ext> and returns the stored relative path. */
export async function saveUploadedFile(file: File, subdir: UploadSubdir): Promise<string> {
  const dir = path.join(uploadsRoot(), subdir);
  await mkdir(dir, { recursive: true });

  const ext = safeExtension(file.name);
  const fileName = `${randomUUID()}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, fileName), buffer);

  return `${subdir}/${fileName}`;
}

export interface StoredFile {
  buffer: Buffer;
  contentType: string;
}

/** Reads a previously stored file by its DB-stored relative path. Returns null if missing or the path escapes the uploads root. */
export async function readUploadedFile(relativePath: string): Promise<StoredFile | null> {
  const root = uploadsRoot();
  const resolved = path.resolve(root, relativePath);

  if (!resolved.startsWith(root + path.sep) && resolved !== root) {
    return null;
  }

  try {
    const buffer = await readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    return { buffer, contentType: MIME_TYPES[ext] ?? "application/octet-stream" };
  } catch {
    return null;
  }
}

export async function deleteUploadedFile(relativePath: string): Promise<void> {
  const root = uploadsRoot();
  const resolved = path.resolve(root, relativePath);

  if (!resolved.startsWith(root + path.sep) && resolved !== root) {
    return;
  }

  try {
    await unlink(resolved);
  } catch {
    // Already gone; nothing to do.
  }
}
