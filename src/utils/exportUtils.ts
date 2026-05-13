import jsPDF from "jspdf";

interface AnalysisExportRow {
  id: string;
  tumor_detected: boolean;
  tumor_size: number | null;
  stage: number | null;
  confidence: number | null;
  cancer_type: string | null;
  tumor_location: string | null;
  ai_urgency: string | null;
  created_at: string;
  user_id: string;
}

export const exportCSV = (analyses: AnalysisExportRow[], filename = "thyroai-export.csv") => {
  const headers = ["ID", "Date", "Tumor Detected", "Size (cm)", "Stage", "Confidence", "Cancer Type", "Location", "Urgency"];
  const rows = analyses.map((a) => [
    a.id,
    new Date(a.created_at).toLocaleDateString(),
    a.tumor_detected ? "Yes" : "No",
    a.tumor_size ?? "",
    a.stage ?? "",
    a.confidence ? `${(a.confidence * 100).toFixed(0)}%` : "",
    a.cancer_type ?? "",
    a.tumor_location ?? "",
    a.ai_urgency ?? "",
  ]);
  const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportPDF = (analyses: AnalysisExportRow[], stats: { total: number; highRisk: number; avgSize: string }) => {
  const doc = new jsPDF();
  doc.setFontSize(20);
  doc.text("ThyroAI Analytics Report", 20, 25);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 33);

  doc.setFontSize(14);
  doc.setTextColor(0);
  doc.text("Summary", 20, 48);
  doc.setFontSize(11);
  doc.text(`Total Scans: ${stats.total}`, 25, 58);
  doc.text(`High Risk Cases: ${stats.highRisk}`, 25, 66);
  doc.text(`Average Tumor Size: ${stats.avgSize} cm`, 25, 74);

  doc.setFontSize(14);
  doc.text("Recent Analyses", 20, 92);
  let y = 102;
  doc.setFontSize(9);
  analyses.slice(0, 30).forEach((a) => {
    if (y > 270) { doc.addPage(); y = 20; }
    doc.text(
      `${new Date(a.created_at).toLocaleDateString()} | Stage ${a.stage ?? "?"} | ${a.cancer_type ?? "Unknown"} | ${a.tumor_location ?? "N/A"} | ${a.ai_urgency ?? "routine"}`,
      25, y
    );
    y += 8;
  });

  doc.save("thyroai-report.pdf");
};
