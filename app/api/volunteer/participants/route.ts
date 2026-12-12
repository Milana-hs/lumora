import type { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getVolunteerSession } from "@/lib/auth/session";
import { listVerifiedUnattendedRegistrationEvents } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const volunteer = await getVolunteerSession();
  if (!volunteer) return jsonError("Unauthorized", 401);

  const searchTerm = request.nextUrl.searchParams.get("q")?.trim() || undefined;
  const participantId = request.nextUrl.searchParams.get("participantId")?.trim() || undefined;
  const results = await listVerifiedUnattendedRegistrationEvents({ searchTerm, participantId });
  return jsonOk(results);
}
