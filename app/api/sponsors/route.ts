import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { SponsorShowcaseRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

const TIER_ORDER = "FIELD(tier, 'title', 'gold', 'silver', 'partner')";

export async function GET() {
  try {
    const sponsors = await query<SponsorShowcaseRow>(
      `SELECT * FROM sponsor_showcase ORDER BY ${TIER_ORDER}, display_order ASC, name ASC`
    );
    return jsonOk(sponsors);
  } catch (err) {
    console.error("Fetch sponsor showcase error:", err);
    return jsonError("Server error while fetching sponsors", 500);
  }
}
