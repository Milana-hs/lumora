import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { sponsorSchema } from "@/lib/validation/sponsor";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = sponsorSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid sponsor data");
    }
    const data = parsed.data;

    const id = randomUUID();
    await query(
      `INSERT INTO sponsors (id, company_name, contact_person, email, phone, sponsorship_type, message)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, data.company_name, data.contact_person, data.email, data.phone, data.sponsorship_type, data.message || null]
    );

    return jsonOk({ id }, 201);
  } catch (err) {
    console.error("Sponsor inquiry error:", err);
    return jsonError("Server error while submitting sponsor inquiry", 500);
  }
}
