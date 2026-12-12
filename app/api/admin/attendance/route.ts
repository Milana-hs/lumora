import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import { listAllAttendance } from "@/lib/queries";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const attendance = await listAllAttendance();
  return jsonOk(attendance);
}
