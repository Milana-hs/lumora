import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) return jsonError("Unauthorized", 401);

    const { id: eventId } = await params;
    const formData = await request.formData();
    const file = formData.get("image") as File | null;

    if (!file) {
      return jsonError("No image file provided");
    }

    // Verify event exists
    const eventResult = await query("SELECT id FROM events WHERE id = ?", [eventId]);
    if (eventResult.length === 0) {
      return jsonError("Event not found");
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), "public", "uploads", "events");
    await mkdir(uploadsDir, { recursive: true });

    // Generate unique filename
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(7);
    const originalName = file.name.replace(/[^a-zA-Z0-9.-]/g, "");
    const filename = `event-${eventId}-${timestamp}-${random}-${originalName}`;
    const filepath = join(uploadsDir, filename);
    const imagePath = `/uploads/events/${filename}`;

    // Save file
    const buffer = await file.arrayBuffer();
    await writeFile(filepath, Buffer.from(buffer));

    // Update event with image path
    await query("UPDATE events SET image_path = ? WHERE id = ?", [imagePath, eventId]);

    return jsonOk({ image_path: imagePath }, 201);
  } catch (err) {
    console.error("Image upload error:", err);
    return jsonError("Server error while uploading image", 500);
  }
}
