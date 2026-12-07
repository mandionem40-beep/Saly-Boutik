import { Download } from "lucide-react";

function toCsv(rows) {
  const headers = Object.keys(rows[0]);
  const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  return [headers.map(escape).join(";"), ...rows.map((row) => headers.map((header) => escape(row[header])).join(";"))].join("\r\n");
}

export default function ExportButton({ filename = "export.csv", rows = [], label = "Exporter CSV" }) {
  const download = () => {
    if (!rows.length) return;
    const blob = new Blob([`﻿${toCsv(rows)}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      type="button"
      onClick={download}
      disabled={!rows.length}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12px] font-semibold text-[#111] transition-colors hover:bg-[#F8F9FA] disabled:opacity-40"
    >
      <Download className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
