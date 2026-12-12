import { query } from "@/lib/db";

interface SettingRow {
  setting_key: string;
  setting_value: string | null;
}

/** Admin-editable single values (homepage image, pass pricing, etc.) that shouldn't need a redeploy to change. */
export async function getSetting(key: string, fallback: string): Promise<string> {
  const rows = await query<SettingRow>("SELECT setting_value FROM site_settings WHERE setting_key = ?", [key]);
  const value = rows[0]?.setting_value;
  return value === null || value === undefined || value === "" ? fallback : value;
}

/** Batch-reads several settings in one query — use when a page needs more than one. */
export async function getSettings(keys: string[]): Promise<Record<string, string | null>> {
  if (keys.length === 0) return {};
  const rows = await query<SettingRow>(
    `SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN (${keys.map(() => "?").join(",")})`,
    keys
  );
  const found = new Map(rows.map((r) => [r.setting_key, r.setting_value]));
  return Object.fromEntries(keys.map((k) => [k, found.get(k) ?? null]));
}

export async function setSetting(key: string, value: string): Promise<void> {
  await query(
    "INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)",
    [key, value]
  );
}

/** Numeric settings (pricing, fees) — parses with a fallback for missing/invalid values. */
export async function getSettingNumber(key: string, fallback: number): Promise<number> {
  const raw = await getSetting(key, String(fallback));
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}
