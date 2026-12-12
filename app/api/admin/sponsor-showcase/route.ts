import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { query } from "@/lib/db";
import { savePublicUploadedFile } from "@/lib/public-files";
import { sponsorShowcaseSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { SponsorShowcaseRow } from "@/types/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const sponsors = await query<SponsorShowcaseRow>(
    "SELECT * FROM sponsor_showcase ORDER BY display_order ASC, name ASC"
  );
  return jsonOk(sponsors);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const formData = await request.formData();
  const parsed = sponsorShowcaseSchema.safeParse({
    name: formData.get("name") ?? undefined,
    tier: formData.get("tier") ?? undefined,
    website_url: formData.get("website_url") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid sponsor data");

  const logo = formData.get("logo");
  const logoPath =
    logo instanceof File && logo.size > 0 ? await savePublicUploadedFile(logo, "sponsor-logos") : null;

  const id = randomUUID();
  await query(
    `INSERT INTO sponsor_showcase (id, name, tier, logo_path, website_url, display_order)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, parsed.data.name, parsed.data.tier, logoPath, parsed.data.website_url || null, parsed.data.display_order]
  );

  return jsonOk({ id }, 201);
}
