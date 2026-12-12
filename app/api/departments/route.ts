import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { DepartmentRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const departments = await query<DepartmentRow>(
      "SELECT * FROM departments ORDER BY display_order ASC, name ASC"
    );
    return jsonOk(departments);
  } catch (err) {
    console.error("Fetch departments error:", err);
    return jsonError("Server error while fetching departments", 500);
  }
}
