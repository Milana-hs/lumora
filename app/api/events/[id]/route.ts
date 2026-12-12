import type { NextRequest } from "next/server";
import { query, queryOne } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { EventRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const event = await queryOne<EventRow>("SELECT * FROM events WHERE id = ?", [id]);
    if (!event) return jsonError("Event not found", 404);

    const related = await query<EventRow>(
      "SELECT * FROM events WHERE department = ? AND id != ? AND is_registrable = 1 ORDER BY name ASC LIMIT 4",
      [event.department, event.id]
    );

    return jsonOk({ event, related });
  } catch (err) {
    console.error("Fetch event error:", err);
    return jsonError("Server error while fetching event", 500);
  }
}
