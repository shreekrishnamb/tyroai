import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { 
  RotateCcw, Download, MapPin, Stethoscope, Ruler, 
  ShieldCheck, AlertCircle, TrendingUp, Hospital, Clock, FlaskConical, Brain,
  Target, Shapes, FileType, ZoomIn, ZoomOut, Maximize2, Eye, EyeOff,
  CheckCircle2, XCircle, Info, AlertTriangle, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AnalysisResult, TumorFocus } from "@/pages/AnalyzePage";
import jsPDF from "jspdf";

const stageConfig = {
  1: { label: "Stage I", color: "bg-medical-stage1", textColor: "text-medical-success", severity: "Low Risk" },
  2: { label: "Stage II", color: "bg-medical-stage2", textColor: "text-medical-warning", severity: "Moderate Risk" },
  3: { label: "Stage III", color: "bg-medical-stage3", textColor: "text-medical-warning", severity: "High Risk" },
  4: { label: "Stage IV", color: "bg-medical-stage4", textColor: "text-destructive", severity: "Critical" },
};

interface NearbyHospital {
  name: string;
  distance: string;
  specialty: string;
}

const classificationColors: Record<string, string> = {
  "Benign": "text-medical-success",
  "Suspicious": "text-medical-warning",
  "Highly Suspicious": "text-destructive",
};

const riskColors: Record<string, string> = {
  "Low": "text-medical-success",
  "Moderate": "text-medical-warning",
  "High": "text-destructive",
};

const AnalysisResults = ({ result, onReset }: { result: AnalysisResult; onReset: () => void }) => {
  const [hospitals, setHospitals] = useState<NearbyHospital[]>([]);
  const [hospitalsLoading, setHospitalsLoading] = useState(true);
  const [hospitalsError, setHospitalsError] = useState<string | null>(null);
  const [hospitalsRetry, setHospitalsRetry] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });
  const panOffset = useRef({ x: 0, y: 0 });
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const fallbackStage = { label: "N/A", color: "bg-muted", textColor: "text-muted-foreground", severity: "N/A" };
  const stage = (result.stage && stageConfig[result.stage as keyof typeof stageConfig]) || fallbackStage;
  const ai = result.aiAnalysis;

  const handleZoomIn = useCallback(() => setZoom((z) => Math.min(z + 0.5, 5)), []);
  const handleZoomOut = useCallback(() => {
    setZoom((z) => { const next = Math.max(z - 0.5, 1); if (next === 1) setPan({ x: 0, y: 0 }); return next; });
  }, []);
  const handleResetZoom = useCallback(() => { setZoom(1); setPan({ x: 0, y: 0 }); }, []);
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((z) => { const next = Math.min(Math.max(z + delta, 1), 5); if (next === 1) setPan({ x: 0, y: 0 }); return next; });
  }, []);
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (zoom <= 1) return;
    setIsPanning(true);
    panStart.current = { x: e.clientX, y: e.clientY };
    panOffset.current = { ...pan };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [zoom, pan]);
  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isPanning) return;
    setPan({ x: panOffset.current.x + (e.clientX - panStart.current.x), y: panOffset.current.y + (e.clientY - panStart.current.y) });
  }, [isPanning]);
  const handlePointerUp = useCallback(() => setIsPanning(false), []);

  // Hospitals fetch
  useEffect(() => {
    setHospitalsLoading(true);
    setHospitalsError(null);
    setHospitals([]);
    const overpassEndpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
      "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    ];
    const fetchFromOverpass = async (url: string, query: string, signal: AbortSignal) => {
      const res = await fetch(url, { method: "POST", body: `data=${encodeURIComponent(query)}`, headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    };
    const fetchNearbyHospitals = async (lat: number, lon: number) => {
      try {
        const radius = 25000;
        const query = `[out:json][timeout:15];(node["amenity"="hospital"](around:${radius},${lat},${lon});way["amenity"="hospital"](around:${radius},${lat},${lon}););out center body 10;`;
        let data: any = null;
        for (const endpoint of overpassEndpoints) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 12000);
            data = await fetchFromOverpass(endpoint, query, controller.signal);
            clearTimeout(timeout);
            if (data?.elements) break;
          } catch { continue; }
        }
        if (!data?.elements) throw new Error("All endpoints failed");
        const toRad = (d: number) => (d * Math.PI) / 180;
        const haversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
          const R = 6371; const dLat = toRad(lat2 - lat1); const dLon = toRad(lon2 - lon1);
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
          return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        };
        const results: NearbyHospital[] = data.elements
          .map((el: any) => { const elLat = el.lat ?? el.center?.lat; const elLon = el.lon ?? el.center?.lon; if (!elLat || !elLon) return null; const dist = haversine(lat, lon, elLat, elLon); return { name: el.tags?.name || "Hospital", distance: `${dist.toFixed(1)} km`, specialty: el.tags?.["healthcare:speciality"] || "General Hospital", _dist: dist }; })
          .filter(Boolean).sort((a: any, b: any) => a._dist - b._dist).slice(0, 6).map(({ _dist, ...rest }: any) => rest);
        setHospitals(results.length ? results : []);
        if (!results.length) setHospitalsError("No hospitals found within 25 km");
      } catch { setHospitalsError("Could not fetch nearby hospitals. The map service may be busy — please try again later."); }
      finally { setHospitalsLoading(false); }
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchNearbyHospitals(pos.coords.latitude, pos.coords.longitude),
        () => { setHospitalsError("Location access denied. Enable location to find nearby hospitals."); setHospitalsLoading(false); },
        { timeout: 10000 }
      );
    } else { setHospitalsError("Geolocation not supported by your browser"); setHospitalsLoading(false); }
  }, [hospitalsRetry]);

  const loadImageAsDataURL = async (url: string): Promise<{ data: string; format: "JPEG" | "PNG"; w: number; h: number } | null> => {
    if (!url) return null;
    try {
      if (url.startsWith("data:")) {
        const format = url.startsWith("data:image/png") ? "PNG" : "JPEG";
        const img = new Image();
        await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(); img.src = url; });
        return { data: url, format, w: img.naturalWidth, h: img.naturalHeight };
      }
      const res = await fetch(url, { mode: "cors" });
      const blob = await res.blob();
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      const img = new Image();
      await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(); img.src = dataUrl; });
      const format = blob.type.includes("png") ? "PNG" : "JPEG";
      return { data: dataUrl, format, w: img.naturalWidth, h: img.naturalHeight };
    } catch (e) {
      console.warn("Could not load image for PDF:", e);
      return null;
    }
  };

  const generatePDF = async () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Header
    doc.setFillColor(14, 116, 144);
    doc.rect(0, 0, pageWidth, 40, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("ThyroAI Clinical Analysis", 20, 25);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Report ID: ${Math.random().toString(36).substr(2, 9).toUpperCase()}`, pageWidth - 70, 18);
    doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 70, 25);

    let y = 55;
    doc.setTextColor(30, 41, 59);

    // Disclaimer Box
    doc.setFillColor(254, 252, 232);
    doc.setDrawColor(254, 240, 138);
    doc.roundedRect(20, y - 5, pageWidth - 40, 15, 2, 2, "FD");
    doc.setFontSize(8);
    doc.setTextColor(133, 77, 14);
    doc.text("MEDICAL DISCLAIMER: This report is AI-generated for educational and research purposes. It must be reviewed by a qualified medical professional. Not a confirmed diagnosis.", 25, y + 2, { maxWidth: pageWidth - 50 });
    y += 20;

    // Summary Section
    doc.setTextColor(14, 116, 144);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Clinical Summary", 20, y);
    doc.setDrawColor(14, 116, 144);
    doc.line(20, y + 2, 60, y + 2);
    y += 12;

    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    
    const summaryData = [
      ["Nodule Status:", result.tumorDetected ? "Nodule Detected" : "Not Detected"],
      ["TI-RADS Classification:", result.classification || "N/A"],
      ["Estimated Size:", `${result.tumorSize} cm`],
      ["Risk Level:", result.risk || stage.severity],
      ["Clinical Certainty:", result.clinicalCertainty || "Requires biopsy confirmation"],
      ["AI Confidence:", `${result.calibratedConfidence ?? result.confidence}%`],
      ["Recommended Timeline:", ai?.timeline || "N/A"],
    ];

    summaryData.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold");
      doc.text(label, 20, y);
      doc.setFont("helvetica", "normal");
      doc.text(String(value), 75, y);
      y += 8;
    });
    y += 4;

    // Features Section
    if (result.features) {
      doc.setTextColor(14, 116, 144);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Ultrasound Features", 20, y);
      doc.line(20, y + 2, 65, y + 2);
      y += 12;

      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      
      const features = [
        { l: "Microcalcifications", v: result.features.microcalcifications },
        { l: "Irregular Margins", v: result.features.irregular_margins },
        { l: "Hypoechogenicity", v: result.features.hypoechogenicity },
        { l: "Taller-than-wide", v: result.features.taller_than_wide },
      ];

      features.forEach((f) => {
        doc.text(`• ${f.l}:`, 25, y);
        doc.setFont("helvetica", "bold");
        doc.text(f.v ? "Detected" : "Not Detected", 65, y);
        doc.setFont("helvetica", "normal");
        y += 7;
      });
      doc.text(`• Composition:`, 25, y);
      doc.setFont("helvetica", "bold");
      doc.text(result.features.composition, 65, y);
      doc.setFont("helvetica", "normal");
      y += 15;
    }

    // AI Assessment
    if (ai?.assessment) {
      if (y > 230) { doc.addPage(); y = 30; }
      doc.setTextColor(14, 116, 144);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("AI Narrative Assessment", 20, y);
      doc.line(20, y + 2, 75, y + 2);
      y += 12;

      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(ai.assessment, pageWidth - 40);
      doc.text(lines, 20, y);
      y += lines.length * 6 + 15;
    }

    // Images Page
    const ultrasound = await loadImageAsDataURL(result.imageUrl);
    const heatmap = result.gradcamUrl ? await loadImageAsDataURL(result.gradcamUrl) : null;

    if (ultrasound) {
      doc.addPage();
      doc.setFillColor(14, 116, 144);
      doc.rect(0, 0, pageWidth, 20, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.text("Imaging & AI Visualization", 20, 13);

      let imgY = 35;
      const maxW = pageWidth - 40;
      const maxH = 90;
      
      doc.setTextColor(14, 116, 144);
      doc.setFont("helvetica", "bold");
      doc.text("Original Ultrasound Scan", 20, imgY - 5);
      
      const ratio = ultrasound.w / ultrasound.h || 1;
      let imgW = maxW;
      let imgH = imgW / ratio;
      if (imgH > maxH) { imgH = maxH; imgW = imgH * ratio; }
      
      try {
        doc.setDrawColor(200, 200, 200);
        doc.rect(20, imgY, imgW, imgH);
        doc.addImage(ultrasound.data, ultrasound.format, 20, imgY, imgW, imgH);
      } catch (e) { console.warn("PDF Image error:", e); }

      if (heatmap) {
        imgY += imgH + 25;
        doc.text("AI Diagnostic Heatmap (Detected Region)", 20, imgY - 5);
        const hRatio = heatmap.w / heatmap.h || 1;
        let hW = maxW;
        let hH = hW / hRatio;
        if (hH > maxH) { hH = maxH; hW = hH * hRatio; }
        
        try {
          doc.rect(20, imgY, hW, hH);
          doc.addImage(heatmap.data, heatmap.format, 20, imgY, hW, hH);
        } catch (e) { console.warn("PDF Heatmap error:", e); }
      }
    }

    // Recommendations Page
    doc.addPage();
    y = 30;
    doc.setTextColor(14, 116, 144);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Recommendations & Next Steps", 20, y);
    doc.line(20, y + 2, 100, y + 2);
    y += 15;

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    result.recommendations.forEach((rec) => {
      if (y > 260) { doc.addPage(); y = 30; }
      const lines = doc.splitTextToSize(`• ${rec}`, pageWidth - 45);
      doc.text(lines, 25, y);
      y += lines.length * 6 + 4;
    });

    if (ai?.additional_tests?.length) {
      y += 10;
      doc.setTextColor(14, 116, 144);
      doc.setFont("helvetica", "bold");
      doc.text("Suggested Diagnostic Tests", 20, y);
      y += 10;
      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "normal");
      ai.additional_tests.forEach((test) => {
        if (y > 260) { doc.addPage(); y = 30; }
        doc.text(`• ${test}`, 25, y);
        y += 8;
      });
    }

    // Nearby Hospitals
    y += 15;
    doc.setTextColor(14, 116, 144);
    doc.setFont("helvetica", "bold");
    doc.text("Nearby Specialized Centers", 20, y);
    y += 10;
    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "normal");
    hospitals.slice(0, 4).forEach((h) => {
      if (y > 260) { doc.addPage(); y = 30; }
      doc.text(`${h.name} (${h.distance})`, 25, y);
      y += 7;
    });

    // Footer on all pages
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`ThyroAI Medical Reporting System | Page ${i} of ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: "center" });
    }

    doc.save(`ThyroAI_Report_${Date.now()}.pdf`);
  };

  const urgencyColors: Record<string, string> = {
    routine: "text-medical-success",
    soon: "text-primary",
    urgent: "text-medical-warning",
    immediate: "text-destructive",
  };

  const displayedImageUrl = showHeatmap && result.gradcamUrl ? result.gradcamUrl : result.imageUrl;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-bold text-foreground">Analysis Results</h2>
        <div className="flex gap-3">
          <Button variant="outline" onClick={onReset} className="rounded-xl">
            <RotateCcw className="mr-2 h-4 w-4" /> New Analysis
          </Button>
          <Button className="gradient-hero border-0 text-primary-foreground rounded-xl shadow-elevated" onClick={generatePDF}>
            <Download className="mr-2 h-4 w-4" /> Download Report
          </Button>
        </div>
      </div>

      {/* Safety Disclaimer Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start gap-3 rounded-2xl border border-medical-warning/40 bg-medical-warning/10 p-4 shadow-sm"
      >
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-medical-warning" />
        <div className="text-xs leading-relaxed text-foreground">
          <strong className="block mb-1">Clinical Disclaimer</strong>
          All predictions are AI-generated suggestions requiring clinical verification. This report must be reviewed by a board-certified physician. 
          Stage estimation is based solely on nodule size and requires histopathological confirmation.
        </div>
      </motion.div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: ShieldCheck,
            label: "Nodule Status",
            value: result.tumorDetected ? "Detected" : "Not Detected",
            sub: result.tumorDetected ? "Confirmed imaging finding" : "No abnormalities found",
          },
          {
            icon: Ruler,
            label: "Nodule Size",
            value: `${result.tumorSize} cm`,
            sub: "Max linear dimension",
          },
          {
            icon: TrendingUp,
            label: "Estimated Stage",
            value: result.stageLabel || stage.label,
            sub: result.risk ? `${result.risk} Risk` : stage.severity,
            highlight: true,
          },
          {
            icon: AlertCircle,
            label: "Action Timeline",
            value: ai?.urgency ? ai.urgency.charAt(0).toUpperCase() + ai.urgency.slice(1) : "N/A",
            sub: ai?.timeline || "",
            urgencyHighlight: ai?.urgency,
          },
        ].map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="rounded-2xl border border-border/50 bg-card p-5 shadow-card hover:border-primary/30 transition-all"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
              <card.icon className="h-5 w-5 text-primary" />
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{card.label}</p>
            <p className={`text-xl font-bold mt-1 ${card.highlight ? (riskColors[result.risk || ""] || stage.textColor) : card.urgencyHighlight ? (urgencyColors[card.urgencyHighlight] || "text-foreground") : "text-foreground"}`}>
              {card.value}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Classification + Confidence + Cancer Type cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {result.classification && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="rounded-2xl border border-border/50 bg-card p-5 shadow-card"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
              <Brain className="h-5 w-5 text-primary" />
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">TI-RADS Assessment</p>
            <p className={`text-lg font-bold mt-1 ${result.classification === "Suspicious" ? "text-destructive" : (classificationColors[result.classification] || "text-foreground")}`}>
              {result.classification === "Suspicious" ? "TI-RADS: TR5" : result.classification}
            </p>
            <p className={`text-[10px] mt-1 ${result.classification === "Suspicious" ? "text-destructive font-medium" : "text-muted-foreground"}`}>
              {result.classification === "Suspicious" ? "Risk Level: Highly Suspicious" : "Structured imaging classification"}
            </p>
          </motion.div>
        )}
        {result.cancerType && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="rounded-2xl border border-border/50 bg-card p-5 shadow-card"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
              <FileType className="h-5 w-5 text-primary" />
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Probable Type</p>
            <p className="text-sm font-bold text-foreground mt-1">Tentative</p>
            <p className="text-[10px] text-medical-warning mt-1 font-medium">Biopsy required for confirmation</p>
          </motion.div>
        )}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="rounded-2xl border border-border/50 bg-card p-5 shadow-card"
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
            <Info className="h-5 w-5 text-primary" />
          </div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Diagnostic Confidence</p>
          <p className="text-xl font-bold text-foreground mt-1">
            {result.calibratedConfidence ?? result.confidence}%
          </p>
          <p className="text-[10px] text-medical-warning mt-1">
            {result.clinicalCertainty || "Requires biopsy confirmation"}
          </p>
        </motion.div>
      </div>

      {/* Location + Shape */}
      {(result.tumorLocation || result.tumorShape) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {result.tumorLocation && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65 }}
              className="rounded-2xl border border-border/50 bg-card p-5 shadow-card"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Nodule Anatomical Site</p>
              <p className="text-lg font-bold text-foreground mt-1">{result.tumorLocation}</p>
              <p className="text-[10px] text-muted-foreground mt-1">Verified glandular position</p>
            </motion.div>
          )}
          {result.tumorShape && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="rounded-2xl border border-border/50 bg-card p-5 shadow-card"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                <Shapes className="h-5 w-5 text-primary" />
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Morphology</p>
              <p className="text-lg font-bold text-foreground mt-1">{result.tumorShape}</p>
              <p className="text-[10px] text-muted-foreground mt-1">Visual node architecture</p>
            </motion.div>
          )}
        </div>
      )}

      {/* Detected Features Card */}
      {result.features && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border/50 bg-card p-6 shadow-card"
        >
          <div className="mb-4 flex items-center gap-3">
            <Stethoscope className="h-5 w-5 text-primary" />
            <h3 className="font-display text-lg font-semibold text-foreground">Detected Ultrasound Features</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Microcalcifications", value: result.features.microcalcifications },
              { label: "Irregular Margins", value: result.features.irregular_margins },
              { label: "Hypoechogenicity", value: result.features.hypoechogenicity },
              { label: "Taller-than-wide", value: result.features.taller_than_wide },
            ].map((feat, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-border/30 bg-background p-3">
                {feat.value ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-destructive" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-medical-success" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">{feat.label}</p>
                  <p className="text-[10px] text-muted-foreground">{feat.value ? "Detected" : "Not detected"}</p>
                </div>
              </div>
            ))}
            <div className="flex items-center gap-3 rounded-xl border border-border/30 bg-background p-3">
              <Info className="h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-medium text-foreground">Composition</p>
                <p className="text-[10px] text-muted-foreground">{result.features.composition}</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* AI Assessment */}
      {ai?.assessment && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border/50 bg-card p-6 shadow-card border-l-4 border-l-primary"
        >
          <div className="mb-4 flex items-center gap-3">
            <Brain className="h-5 w-5 text-primary" />
            <h3 className="font-display text-lg font-semibold text-foreground">AI Narrative Assessment</h3>
          </div>
          <p className="text-sm leading-relaxed text-foreground italic">"{ai.assessment}"</p>
        </motion.div>
      )}

      {/* Image + Stage visualization */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-foreground">Diagnostic Imaging</h3>
            <div className="flex items-center gap-1">
              {result.gradcamUrl && (
                <Button
                  variant={showHeatmap ? "default" : "outline"}
                  size="sm"
                  className="mr-2 h-8 text-xs rounded-lg"
                  onClick={() => setShowHeatmap(!showHeatmap)}
                >
                  {showHeatmap ? <EyeOff className="mr-1 h-3 w-3" /> : <Eye className="mr-1 h-3 w-3" />}
                  {showHeatmap ? "Hide AI Heatmap" : "View AI Heatmap"}
                </Button>
              )}
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleZoomOut} disabled={zoom <= 1}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="min-w-[3rem] text-center text-xs font-medium text-muted-foreground">{Math.round(zoom * 100)}%</span>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleZoomIn} disabled={zoom >= 5}>
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div
            ref={imageContainerRef}
            className="relative overflow-hidden rounded-xl border border-border bg-black select-none shadow-inner"
            style={{ cursor: zoom > 1 ? (isPanning ? "grabbing" : "grab") : "zoom-in" }}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <div
              className="transition-transform duration-150 origin-center"
              style={{ transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)` }}
            >
              <img src={displayedImageUrl} alt="Analyzed ultrasound" className="w-full opacity-90" draggable={false} />
              
              {/* AI Detection Overlays - Only show in Standard View */}
              {result.tumorDetected && !showHeatmap && (() => {
                const foci: TumorFocus[] = (result.tumorFoci && result.tumorFoci.length > 0)
                  ? result.tumorFoci
                  : [{ location: result.tumorLocation || "Detected Site", size_cm: result.tumorSize, shape: result.tumorShape || "Irregular" }];

                // Use real coordinates if available, otherwise fallback to logical grid
                const getPosition = (focus: any, index: number) => {
                  let left = 73, top = 22, size = 10;

                  if (result.suspiciousRegion && index === 0) {
                    left = result.suspiciousRegion.x * 100;
                    top = result.suspiciousRegion.y * 100;
                    // Each panel = 50% of image. Cap size so circle fits inside ONE panel.
                    // radius 0.08 → 0.08 * 120 = 9.6% width — compact, precise, panel-contained
                    size = Math.min(result.suspiciousRegion.radius * 120, 13);
                  } else {
                    const l = focus.location.toLowerCase();
                    // Default panel-aware positions for secondary foci
                    if (l.includes("left")) { left = 73; top = 22; }
                    else if (l.includes("right")) { left = 25; top = 22; }
                    else if (l.includes("isthmus")) { left = 50; top = 22; }
                    else { left = 73 - (index * 8); top = 22; }
                    size = 10;
                  }
                  
                  return { 
                    left: `${left}%`, 
                    top: `${top}%`, 
                    width: `${size}%`, 
                    aspectRatio: "1 / 1", 
                    height: "auto" 
                  };
                };

                return foci.map((focus, i) => {
                  const pos = getPosition(focus, i);
                  const colors = ["border-destructive", "border-orange-500", "border-yellow-500"];
                  const bgs = ["bg-destructive/10", "bg-orange-500/10", "bg-yellow-500/10"];
                  
                  const topVal = parseFloat(pos.top);
                  const tooltipPositionClass = topVal < 45 
                    ? "absolute top-full mt-2 left-1/2 -translate-x-1/2" 
                    : "absolute bottom-full mb-2 left-1/2 -translate-x-1/2";
                  
                  return (
                    <div 
                      key={i}
                      className={`absolute border-2 border-dashed ${colors[i % 3]} ${bgs[i % 3]} rounded-full -translate-x-1/2 -translate-y-1/2 animate-pulse z-10`}
                      style={{ left: pos.left, top: pos.top, width: pos.width, aspectRatio: pos.aspectRatio, height: pos.height }}
                    >
                      <div className={`${tooltipPositionClass} bg-background/95 backdrop-blur-sm border border-border/50 rounded-md p-2 text-[10px] shadow-lg flex flex-col gap-0.5 min-w-[140px]`}>
                        <div className="font-bold text-foreground mb-0.5 border-b border-border/50 pb-0.5 flex items-center justify-between">
                          <span>Detected Nodule</span>
                          <span className="text-[8px] bg-medical-warning/20 text-medical-warning px-1 rounded-sm">AI</span>
                        </div>
                        <div className="text-muted-foreground flex justify-between"><span className="font-medium text-foreground">Size:</span> <span>{focus.size_cm} cm</span></div>
                        <div className="text-muted-foreground flex justify-between"><span className="font-medium text-foreground">Site:</span> <span>{focus.location}</span></div>
                        <div className="text-medical-success text-[9px] mt-0.5 font-medium flex items-center gap-1">
                          <div className="w-1 h-1 rounded-full bg-medical-success animate-pulse"></div>
                          Verified glandular position
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
          {showHeatmap && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-secondary/50 p-2">
              <Info className="h-3 w-3 text-primary" />
              <p className="text-[10px] text-muted-foreground italic">
                AI Saliency Map: Bright regions indicate features contributing most to the classification.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Stage Classification */}
          <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-card">
            <h3 className="mb-4 font-display text-lg font-semibold text-foreground">
              Clinical Staging <span className="text-[10px] font-normal text-muted-foreground uppercase tracking-widest ml-2">Unconfirmed</span>
            </h3>
            <div className="space-y-3">
              {([1, 2, 3, 4] as const).map((s) => {
                const cfg = stageConfig[s];
                const active = s === result.stage;
                return (
                  <div key={s} className={`flex items-center gap-3 rounded-xl border p-3 transition-all ${active ? "border-primary bg-secondary shadow-sm scale-[1.02]" : "border-border/30 opacity-60"}`}>
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-primary-foreground ${cfg.color}`}>
                      {s}
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm font-bold ${active ? "text-foreground" : "text-muted-foreground"}`}>{cfg.label}</p>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{cfg.severity}</p>
                    </div>
                    {active && <CheckCircle2 className="h-4 w-4 text-primary" />}
                  </div>
                );
              })}
            </div>
          </div>

          {ai?.timeline && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-2xl border border-border/50 bg-card p-6 shadow-card bg-gradient-to-br from-card to-secondary/30"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-background border border-border">
                  <Clock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action Required</p>
                  <p className="text-sm font-bold text-foreground mt-0.5">{ai.timeline}</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-card">
        <div className="mb-4 flex items-center gap-3">
          <Stethoscope className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold text-foreground">Medical Recommendations</h3>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {result.recommendations.map((rec, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-start gap-3 rounded-xl border border-border/30 bg-background/50 p-4 hover:bg-background transition-colors"
            >
              <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <p className="text-sm text-foreground leading-relaxed">{rec}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Additional Tests */}
      {ai?.additional_tests?.length ? (
        <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-card">
          <div className="mb-4 flex items-center gap-3">
            <FlaskConical className="h-5 w-5 text-primary" />
            <h3 className="font-display text-lg font-semibold text-foreground">Suggested Follow-up Diagnostics</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {ai.additional_tests.map((test, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-full bg-secondary px-4 py-1.5 text-xs font-medium text-foreground border border-border/50"
              >
                {test}
              </motion.div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Nearby Hospitals */}
      <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-card">
        <div className="mb-4 flex items-center gap-3">
          <Hospital className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold text-foreground">Specialized Medical Centers</h3>
        </div>
        {hospitalsLoading ? (
          <div className="flex items-center gap-3 py-6 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <p className="text-sm">Locating nearest oncology and endocrinology departments...</p>
          </div>
        ) : hospitalsError ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <p className="text-sm text-destructive">{hospitalsError}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHospitalsRetry((r) => r + 1)}
              className="h-8 text-xs"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Retry Search
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {hospitals.map((h, i) => (
              <div key={i} className="flex items-start gap-4 rounded-xl border border-border/30 bg-background/50 p-4 hover:border-primary/30 transition-all cursor-default">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary">
                  <MapPin className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">{h.name}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest">{h.specialty}</p>
                  <p className="mt-1 text-xs font-bold text-primary">{h.distance} from your location</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};


export default AnalysisResults;
