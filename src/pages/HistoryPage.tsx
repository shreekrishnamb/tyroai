import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Calendar, Loader2, FileText, Activity, Trash2, Search, ArrowUpDown, GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Warn from "@/components/Warn";
import AnalysisResults from "@/components/AnalysisResults";
import { toast } from "sonner";
import type { AnalysisResult } from "@/pages/AnalyzePage";

interface AnalysisRow {
  id: string;
  tumor_detected: boolean;
  tumor_size: number;
  stage: number | null;
  confidence: number;
  cancer_type: string | null;
  tumor_location: string | null;
  tumor_shape: string | null;
  ai_assessment: string | null;
  ai_recommendations: string[];
  ai_urgency: string | null;
  ai_timeline: string | null;
  ai_additional_tests: string[];
  image_url: string | null;
  created_at: string;
  classification: any;
  risk: any;
  features?: any;
  suspicious_region?: any;
  gradcam_url?: string | null;
}

const HistoryPage = () => {
  const [analyses, setAnalyses] = useState<AnalysisRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedResult, setSelectedResult] = useState<AnalysisResult | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [classificationFilter, setClassificationFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [compareIds, setCompareIds] = useState<Set<string>>(new Set());
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/auth"); return; }
      
      const { data, error } = await supabase.from("analyses").select("*").order("created_at", { ascending: false });
      if (!error && data) {
        // Silently clean up old rows that have broken public URLs instead of signed URLs
        const validAnalyses = (data as unknown as AnalysisRow[]).filter((row) => {
          const isValid = row.image_url?.includes("sign");
          if (!isValid && row.image_url) {
            // Delete broken row from database
            supabase.from("analyses").delete().eq("id", row.id).then(() => console.log("Cleaned up old broken row", row.id));
          }
          return isValid;
        });
        
        setAnalyses(validAnalyses);
      }
      setLoading(false);
    };
    load();
  }, [navigate]);

  const filtered = useMemo(() => {
    let result = [...analyses];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((a) =>
        (a.cancer_type?.toLowerCase().includes(q)) ||
        (a.tumor_location?.toLowerCase().includes(q)) ||
        (a.tumor_shape?.toLowerCase().includes(q)) ||
        (String(a.classification)?.toLowerCase().includes(q))
      );
    }
    if (stageFilter !== "all") {
      result = result.filter((a) => a.stage === Number(stageFilter));
    }
    if (classificationFilter !== "all") {
      result = result.filter((a) => a.classification === classificationFilter);
    }
    if (sortOrder === "oldest") result.reverse();
    return result;
  }, [analyses, searchQuery, stageFilter, classificationFilter, sortOrder]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 2) next.add(id);
      else toast.error("Select at most 2 analyses to compare");
      return next;
    });
  };

  const viewAnalysis = (row: AnalysisRow) => {
    setSelectedResult({
      tumorDetected: row.tumor_detected,
      tumorSize: row.tumor_size,
      stage: (row.stage ?? null) as 1 | 2 | 3 | 4 | null,
      confidence: row.confidence,
      recommendations: row.ai_recommendations || [],
      imageUrl: row.image_url || "",
      cancerType: row.cancer_type || undefined,
      tumorLocation: row.tumor_location || undefined,
      tumorShape: row.tumor_shape || undefined,
      classification: row.classification,
      features: row.features,
      suspiciousRegion: row.suspicious_region,
      gradcamUrl: row.gradcam_url || undefined,
      risk: row.risk,
      aiAnalysis: row.ai_assessment ? {
        assessment: row.ai_assessment,
        recommendations: row.ai_recommendations || [],
        urgency: row.ai_urgency || "routine",
        additional_tests: row.ai_additional_tests || [],
        timeline: row.ai_timeline || "",
        cancer_type: row.cancer_type || "",
        tumor_location: row.tumor_location || "",
        tumor_shape: row.tumor_shape || "",
      } : undefined,
    });
  };

  const deleteAnalysis = async (e: React.MouseEvent, row: AnalysisRow) => {
    e.stopPropagation();
    setDeletingId(row.id);
    try {
      if (row.image_url) {
        const bucketPathRaw = row.image_url.split("/ultrasound-images/")[1];
        if (bucketPathRaw) {
          const bucketPath = bucketPathRaw.split("?")[0];
          await supabase.storage.from("ultrasound-images").remove([decodeURIComponent(bucketPath)]);
        }
      }
      const { error } = await supabase.from("analyses").delete().eq("id", row.id);
      if (error) throw error;
      setAnalyses((prev) => prev.filter((a) => a.id !== row.id));
      toast.success("Analysis deleted");
    } catch {
      toast.error("Failed to delete analysis");
    } finally {
      setDeletingId(null);
    }
  };

  const stageColors: Record<number, string> = { 1: "text-medical-success", 2: "text-medical-warning", 3: "text-medical-warning", 4: "text-destructive" };

  if (selectedResult) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-6 pb-24 pt-28">
          <AnalysisResults result={selectedResult} onReset={() => setSelectedResult(null)} />
        </main>
        <Warn />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-6 pb-24 pt-28">
        <div className="mb-8 text-center">
          <h1 className="mb-3 font-display text-3xl font-bold text-foreground md:text-4xl">Analysis History</h1>
          <p className="text-muted-foreground">View and revisit your past analyses</p>
        </div>

        {!loading && analyses.length > 0 && (
          <div className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search type, location..." className="pl-10" />
            </div>
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Stage" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stages</SelectItem>
                <SelectItem value="1">Stage 1</SelectItem>
                <SelectItem value="2">Stage 2</SelectItem>
                <SelectItem value="3">Stage 3</SelectItem>
                <SelectItem value="4">Stage 4</SelectItem>
              </SelectContent>
            </Select>
            <Select value={classificationFilter} onValueChange={setClassificationFilter}>
              <SelectTrigger className="w-[170px]">
                <SelectValue placeholder="TI-RADS" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classifications</SelectItem>
                <SelectItem value="Benign">Benign</SelectItem>
                <SelectItem value="Suspicious">Suspicious</SelectItem>
                <SelectItem value="Highly Suspicious">Highly Suspicious</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setSortOrder((s) => s === "newest" ? "oldest" : "newest")}>
              <ArrowUpDown className="mr-1.5 h-3.5 w-3.5" /> {sortOrder === "newest" ? "Newest" : "Oldest"}
            </Button>
            {compareIds.size === 2 && (
              <Button size="sm" className="gradient-hero border-0 text-primary-foreground" onClick={() => navigate(`/compare?ids=${[...compareIds].join(",")}`)}>
                <GitCompareArrows className="mr-1.5 h-3.5 w-3.5" /> Compare
              </Button>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : analyses.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-md text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
              <FileText className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">No analyses yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">Upload a thyroid ultrasound image to get your first AI analysis.</p>
            <Button className="mt-6 gradient-hero border-0 text-primary-foreground" onClick={() => navigate("/analyze")}>Start First Analysis</Button>
          </motion.div>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">No results match your filters.</p>
        ) : (
          <div className="mx-auto max-w-3xl space-y-4">
            {filtered.map((row, i) => (
              <motion.div
                key={row.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => viewAnalysis(row)}
                className={`flex cursor-pointer items-center gap-4 rounded-2xl border bg-card p-5 shadow-card transition-all hover:border-primary/30 hover:shadow-elevated ${compareIds.has(row.id) ? "border-primary ring-2 ring-primary/20" : "border-border/50"}`}
              >
                <input
                  type="checkbox"
                  checked={compareIds.has(row.id)}
                  onChange={(e) => { e.stopPropagation(); toggleCompare(row.id); }}
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 h-4 w-4 rounded border-border accent-primary"
                />
                {row.image_url ? (
                  <img src={row.image_url} alt="Ultrasound thumbnail" className="h-12 w-12 shrink-0 rounded-xl object-cover border border-border" />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary">
                    <Activity className="h-6 w-6 text-primary" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">{row.cancer_type || `Stage ${row.stage} Analysis`}</p>
                    <span className={`text-xs font-medium ${stageColors[row.stage] || "text-foreground"}`}>Stage {row.stage}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{row.tumor_size} cm nodule</span>
                    {row.tumor_location && <span>• {row.tumor_location}</span>}
                    {row.tumor_shape && <span>• {row.tumor_shape}</span>}
                    {row.classification && (
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        row.classification === "Benign" ? "border-medical-success/40 text-medical-success bg-medical-success/10" :
                        row.classification === "Highly Suspicious" ? "border-destructive/40 text-destructive bg-destructive/10" :
                        "border-medical-warning/40 text-medical-warning bg-medical-warning/10"
                      }`}>
                        {row.classification}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {new Date(row.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
                <button
                  onClick={(e) => deleteAnalysis(e, row)}
                  disabled={deletingId === row.id}
                  className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                  title="Delete analysis"
                >
                  {deletingId === row.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </main>
      <Warn />
    </div>
  );
};

export default HistoryPage;
