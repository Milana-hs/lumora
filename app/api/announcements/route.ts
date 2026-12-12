import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { AnnouncementRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const announcements = await query<AnnouncementRow>(
      "SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC"
    );
    return jsonOk(announcements);
  } catch (err) {
    console.error("Fetch announcements error:", err);
    return jsonError("Server error while fetching announcements", 500);
  }
}
