import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { VenueRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const venues = await query<VenueRow>("SELECT * FROM venues ORDER BY display_order ASC, name ASC");
    return jsonOk(venues);
  } catch (err) {
    console.error("Fetch venues error:", err);
    return jsonError("Server error while fetching venues", 500);
  }
}
