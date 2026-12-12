import { clearVolunteerSession } from "@/lib/auth/session";
import { jsonOk } from "@/lib/api-response";

export async function POST() {
  await clearVolunteerSession();
  return jsonOk({ loggedOut: true });
}
