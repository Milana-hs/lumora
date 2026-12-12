import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

// Public, aggregate-only counts for the Home page stats strip. No per-record
// data is exposed, just totals — safe to expose without auth.
export async function GET() {
  try {
    const [[events], [departments], [participants]] = await Promise.all([
      query<{ count: number }>(
        "SELECT COUNT(*) AS count FROM events WHERE is_registrable = 1"
      ),
      query<{ count: number }>("SELECT COUNT(*) AS count FROM departments"),
      query<{ count: number }>("SELECT COUNT(*) AS count FROM participants"),
    ]);

    return jsonOk({
      totalEvents: events?.count ?? 0,
      totalDepartments: departments?.count ?? 0,
      totalParticipants: participants?.count ?? 0,
    });
  } catch (err) {
    console.error("Fetch stats error:", err);
    return jsonError("Server error while fetching stats", 500);
  }
}
