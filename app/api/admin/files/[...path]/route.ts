import type { NextRequest } from "next/server";
import { readUploadedFile } from "@/lib/files";
import { getAdminSession } from "@/lib/auth/session";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const admin = await getAdminSession();
  if (!admin) return new Response("Unauthorized", { status: 401 });

  const { path: segments } = await params;
  const relativePath = segments.join("/");

  const file = await readUploadedFile(relativePath);
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.buffer), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "no-store",
    },
  });
}
