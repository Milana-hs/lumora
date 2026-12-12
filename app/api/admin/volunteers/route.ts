import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { volunteerCreateSchema } from "@/lib/validation/volunteer";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { VolunteerRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const volunteers = await query<Omit<VolunteerRow, "password_hash">>(
    "SELECT id, name, is_active, created_at FROM volunteers ORDER BY created_at DESC"
  );
  return jsonOk(volunteers);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const body = await request.json();
  const parsed = volunteerCreateSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid volunteer data");

  const id = randomUUID();
  const passwordHash = await hashPassword(parsed.data.password);

  try {
    await query("INSERT INTO volunteers (id, name, password_hash) VALUES (?, ?, ?)", [
      id,
      parsed.data.name,
      passwordHash,
    ]);
  } catch (err) {
    const mysqlErr = err as { code?: string };
    if (mysqlErr.code === "ER_DUP_ENTRY") return jsonError("A volunteer with that name already exists");
    throw err;
  }

  return jsonOk({ id, name: parsed.data.name }, 201);
}
