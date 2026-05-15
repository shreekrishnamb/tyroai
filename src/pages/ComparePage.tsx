import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Warn from "@/components/Warn";

interface CompareRow {
  id: string;
  tumor_detected: boolean;
  tumor_size: number;
  stage: number | null;
  confidence: number;
  cancer_type: string | null;
  tumor_location: string | null;
  tumor_shape: string | null;
  ai_assessment: string | null;
  ai_urgency: string | null;
  image_url: string | null;
  created_at: string;
}

const ComparePage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<CompareRow[]>([]);
  const [loading, setLoading] = useState(true);

  const ids = new URLSearchParams(location.search).get("ids")?.split(",") || [];

  useEffect(() => {
    if (ids.length !== 2) { navigate("/history"); return; }
    const load = async () => {
      const { data } = await supabase.from("analyses").select("*").in("id", ids);
      if (data) setAnalyses(data as unknown as CompareRow[]);
      setLoading(false);
    };
    load();
  }, []);

  const stageColors: Record<number, string> = { 1: "text-medical-success", 2: "text-medical-warning", 3: "text-medical-warning", 4: "text-destructive" };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-6 pb-24 pt-28">
        <div className="mb-6 flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate("/history")}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
          </Button>
          <h1 className="font-display text-2xl font-bold text-foreground">Compare Analyses</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Activity className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : analyses.length !== 2 ? (
          <p className="text-center text-muted-foreground">Select exactly 2 analyses to compare.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {analyses.map((a) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-border/50 bg-card p-6 shadow-card">
                {a.image_url && (
                  <img src={a.image_url} alt="Ultrasound" className="mb-4 w-full rounded-xl border border-border object-cover" style={{ maxHeight: 200 }} />
                )}
                <p className="text-xs text-muted-foreground mb-3">
                  {new Date(a.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                </p>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">Stage</p>
                    <p className={`text-lg font-bold ${a.stage ? (stageColors[a.stage] || "text-foreground") : "text-muted-foreground"}`}>
                      {a.stage ?? "N/A"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">Tumor Size</p>
                    <p className="text-lg font-bold text-foreground">{a.tumor_size} cm</p>
                  </div>
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">Confidence</p>
                    <p className="text-lg font-bold text-foreground">{(a.confidence * 100).toFixed(0)}%</p>
                  </div>
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">Urgency</p>
                    <p className="text-sm font-semibold text-foreground capitalize">{a.ai_urgency || "N/A"}</p>
                  </div>
                </div>

                {a.cancer_type && <p className="text-sm text-foreground mb-1"><span className="text-muted-foreground">Type:</span> {a.cancer_type}</p>}
                {a.tumor_location && <p className="text-sm text-foreground mb-1"><span className="text-muted-foreground">Location:</span> {a.tumor_location}</p>}
                {a.tumor_shape && <p className="text-sm text-foreground mb-1"><span className="text-muted-foreground">Shape:</span> {a.tumor_shape}</p>}

                {a.ai_assessment && (
                  <div className="mt-4 rounded-lg border border-border/50 bg-secondary/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1">AI Assessment</p>
                    <p className="text-sm text-foreground">{a.ai_assessment}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </main>
      <Warn />
    </div>
  );
};

export default ComparePage;
