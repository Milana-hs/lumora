import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { faqSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { FaqRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const faqs = await query<FaqRow>("SELECT * FROM faqs ORDER BY display_order ASC, created_at ASC");
  return jsonOk(faqs);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const body = await request.json();
  const parsed = faqSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid FAQ data");

  const id = randomUUID();
  await query("INSERT INTO faqs (id, question, answer, display_order) VALUES (?, ?, ?, ?)", [
    id,
    parsed.data.question,
    parsed.data.answer,
    parsed.data.display_order,
  ]);

  return jsonOk({ id }, 201);
}
