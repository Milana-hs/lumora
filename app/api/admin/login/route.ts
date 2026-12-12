import type { NextRequest } from "next/server";
import { z } from "zod";
import { queryOne } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createAdminSession } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { AdminUserRow } from "@/types/db";

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return jsonError("Username and password are required");

    const admin = await queryOne<AdminUserRow>(
      "SELECT * FROM admin_users WHERE username = ?",
      [parsed.data.username]
    );
    if (!admin) return jsonError("Invalid credentials", 401);

    const valid = await verifyPassword(parsed.data.password, admin.password_hash);
    if (!valid) return jsonError("Invalid credentials", 401);

    await createAdminSession({ id: admin.id, username: admin.username });
    return jsonOk({ username: admin.username });
  } catch (err) {
    console.error("Admin login error:", err);
    return jsonError("Server error during login", 500);
  }
}
