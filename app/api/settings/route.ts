import { getSettings } from "@/lib/settings";
import { jsonOk } from "@/lib/api-response";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

// Explicit allowlist: site_settings may later hold admin-only values, so this public,
// unauthenticated route only ever returns keys named here, never the whole table.
const PUBLIC_KEYS = [
  "homepage_brochure_image",
  "live_show_guest_photo",
  "general_registration_fee",
  "pass_price_other_student",
  "pass_price_family_member",
  "pass_price_open",
  "pass_price_group_upto9",
  "pass_price_group_10to19",
  "pass_price_group_20to29",
  "pass_price_group_30plus",
];

export async function GET() {
  const settings = await getSettings(PUBLIC_KEYS);
  return jsonOk(settings);
}
