import { clearAdminSession } from "@/lib/auth/session";
import { jsonOk } from "@/lib/api-response";

export async function POST() {
  await clearAdminSession();
  return jsonOk({ loggedOut: true });
}
