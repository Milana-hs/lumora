import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { EventRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // confirmed_count lets the registration page show a capacity-limited event as full and stop
    // it from being selected, instead of only rejecting it after someone fills in the whole form.
    const events = await query<EventRow & { confirmed_count: number }>(
      `SELECT e.*,
         (SELECT COUNT(*) FROM registration_events re
          JOIN registrations r ON r.id = re.registration_id
          WHERE re.event_id = e.id AND r.status = 'confirmed') AS confirmed_count
       FROM events e
       WHERE e.is_registrable = 1
       ORDER BY e.department ASC, e.name ASC`
    );
    return jsonOk(events);
  } catch (err) {
    console.error("Fetch events error:", err);
    return jsonError("Server error while fetching events", 500);
  }
}
