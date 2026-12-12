/**
 * A .xlsx workbook with one worksheet per named sheet, downloaded client-side. Used where a
 * single flat CSV can't represent the data well — e.g. participants (Sheet 1) alongside a
 * separate team-wise breakdown (Sheet 2) in one file, rather than two disconnected downloads.
 */
export async function exportToExcel(sheets: { name: string; rows: Record<string, unknown>[] }[], filename: string) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();

  for (const { name, rows } of sheets) {
    const sheet = workbook.addWorksheet(name);
    if (rows.length === 0) continue;
    sheet.columns = Object.keys(rows[0]).map((key) => ({
      header: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      key,
      width: 22,
    }));
    sheet.addRows(rows);
    sheet.getRow(1).font = { bold: true };
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}_${new Date().toISOString().split("T")[0]}.xlsx`;
  a.click();
  window.URL.revokeObjectURL(url);
}

export function exportToCSV<T extends object>(data: T[], filename: string) {
  if (data.length === 0) return;

  const rows_ = data as unknown as Record<string, unknown>[];
  const headers = Object.keys(rows_[0]).join(",");
  const rows = rows_
    .map((row) =>
      Object.values(row)
        .map((value) => {
          if (typeof value === "string") return `"${value.replace(/"/g, '""')}"`;
          if (Array.isArray(value)) return `"${value.join(", ")}"`;
          return String(value ?? "");
        })
        .join(",")
    )
    .join("\n");

  const csv = `${headers}\n${rows}`;
  const blob = new Blob([csv], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  window.URL.revokeObjectURL(url);
}
