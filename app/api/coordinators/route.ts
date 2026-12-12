import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { CoordinatorRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const coordinators = await query<CoordinatorRow>(
      "SELECT * FROM coordinators ORDER BY display_order ASC, name ASC"
    );
    return jsonOk(coordinators);
  } catch (err) {
    console.error("Fetch coordinators error:", err);
    return jsonError("Server error while fetching coordinators", 500);
  }
}
