import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import { getAnalyticsSummary } from "@/lib/analytics";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const summary = await getAnalyticsSummary();
  return jsonOk(summary);
}
