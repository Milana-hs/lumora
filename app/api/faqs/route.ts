import { query } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/api-response";
import type { FaqRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const faqs = await query<FaqRow>("SELECT * FROM faqs ORDER BY display_order ASC, created_at ASC");
    return jsonOk(faqs);
  } catch (err) {
    console.error("Fetch faqs error:", err);
    return jsonError("Server error while fetching FAQs", 500);
  }
}
