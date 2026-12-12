import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import { listAllRegistrations } from "@/lib/queries";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  try {
    const registrations = await listAllRegistrations();
    return jsonOk(registrations);
  } catch (err) {
    console.error("Fetch participants error:", err);
    return jsonError("Server error while fetching participants", 500);
  }
}
