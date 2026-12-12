import type { NextRequest } from "next/server";
import { query, queryOne } from "@/lib/db";
import { savePublicUploadedFile, deletePublicUploadedFile } from "@/lib/public-files";
import { sponsorShowcaseSchema } from "@/lib/validation/site-content";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth/session";
import type { SponsorShowcaseRow } from "@/types/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const formData = await request.formData();
  const parsed = sponsorShowcaseSchema.partial().safeParse({
    name: formData.get("name") ?? undefined,
    tier: formData.get("tier") ?? undefined,
    website_url: formData.get("website_url") ?? undefined,
    display_order: formData.get("display_order") ?? undefined,
  });
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid update");

  const updates: string[] = [];
  const values: unknown[] = [];
  const fieldMap: Record<string, unknown> = {
    name: parsed.data.name,
    tier: parsed.data.tier,
    website_url: parsed.data.website_url || null,
    display_order: parsed.data.display_order,
  };
  for (const [key, value] of Object.entries(fieldMap)) {
    if (value !== undefined) {
      updates.push(`${key} = ?`);
      values.push(value);
    }
  }

  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    const existing = await queryOne<SponsorShowcaseRow>("SELECT * FROM sponsor_showcase WHERE id = ?", [id]);
    const logoPath = await savePublicUploadedFile(logo, "sponsor-logos");
    updates.push("logo_path = ?");
    values.push(logoPath);
    if (existing) await deletePublicUploadedFile(existing.logo_path);
  }

  if (updates.length === 0) return jsonError("No fields to update");

  values.push(id);
  await query(`UPDATE sponsor_showcase SET ${updates.join(", ")} WHERE id = ?`, values);
  return jsonOk({ id });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const existing = await queryOne<SponsorShowcaseRow>("SELECT * FROM sponsor_showcase WHERE id = ?", [id]);
  await query("DELETE FROM sponsor_showcase WHERE id = ?", [id]);
  if (existing) await deletePublicUploadedFile(existing.logo_path);
  return jsonOk({ id });
}
