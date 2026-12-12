import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { contactMessageSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = contactMessageSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid message");

    const id = randomUUID();
    await query("INSERT INTO contact_messages (id, name, email, message) VALUES (?, ?, ?, ?)", [
      id,
      parsed.data.name,
      parsed.data.email,
      parsed.data.message,
    ]);

    return jsonOk({ id }, 201);
  } catch (err) {
    console.error("Contact message error:", err);
    return jsonError("Server error while sending your message", 500);
  }
}
