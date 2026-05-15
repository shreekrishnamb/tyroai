import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Users, ScanLine, AlertTriangle, CheckCircle, Activity,
  TrendingUp, BarChart3, Shield, Clock, Bell, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportCSV, exportPDF } from "@/utils/exportUtils";
import PatientManagement from "@/components/admin/PatientManagement";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import Header from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { format, parseISO } from "date-fns";

interface AnalysisRow {
  id: string;
  tumor_detected: boolean;
  tumor_size: number | null;
  stage: number | null;
  confidence: number | null;
  cancer_type: string | null;
  tumor_location: string | null;
  tumor_shape: string | null;
  ai_urgency: string | null;
  ai_assessment: string | null;
  created_at: string;
  user_id: string;
  image_url: string | null;
  classification: string | null;
  risk: string | null;
}

const STAGE_COLORS = ["hsl(142,76%,36%)", "hsl(48,96%,53%)", "hsl(25,95%,53%)", "hsl(0,84%,60%)"];
const RISK_COLORS = ["hsl(142,76%,36%)", "hsl(48,96%,53%)", "hsl(0,84%,60%)"];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { isAdmin, loading: adminLoading } = useAdminCheck();
  const [analyses, setAnalyses] = useState<AnalysisRow[]>([]);
  const [profiles, setProfiles] = useState<{ id: string; email: string | null; full_name: string | null; created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!adminLoading && !isAdmin) {
      navigate("/");
    }
  }, [adminLoading, isAdmin, navigate]);

  useEffect(() => {
    if (!isAdmin) return;
    const fetchData = async () => {
      const [{ data: aData }, { data: pData }] = await Promise.all([
        supabase.from("analyses").select("*").order("created_at", { ascending: false }),
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      ]);
      setAnalyses((aData as AnalysisRow[]) || []);
      setProfiles(pData || []);
      setLoading(false);
    };
    fetchData();
  }, [isAdmin]);

  if (adminLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-6 pt-24 pb-12">
          <div className="grid gap-4 md:grid-cols-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
        </main>
      </div>
    );
  }

  // === Computed stats ===
  const totalScans = analyses.length;
  const highRisk = analyses.filter(a => (a.stage ?? 0) >= 3 || a.classification === "Highly Suspicious").length;
  const normalCases = analyses.filter(a => !a.tumor_detected || a.classification === "Benign").length;
  const avgTumorSize = analyses.filter(a => a.tumor_size).reduce((s, a) => s + (a.tumor_size || 0), 0) / (analyses.filter(a => a.tumor_size).length || 1);

  // Stage distribution
  const stageCounts = [1, 2, 3, 4].map(s => ({
    name: `Stage ${s}`,
    value: analyses.filter(a => a.stage === s).length,
  }));

  // Risk distribution
  const riskData = [
    { name: "Low Risk", value: analyses.filter(a => (a.stage ?? 0) === 1 || a.classification === "Benign").length },
    { name: "Medium Risk", value: analyses.filter(a => (a.stage ?? 0) === 2 || a.classification === "Suspicious").length },
    { name: "High Risk", value: analyses.filter(a => (a.stage ?? 0) >= 3 || a.classification === "Highly Suspicious").length },
  ];

  // Tumor size buckets
  const sizeBuckets = [
    { range: "0-1cm", min: 0, max: 1 },
    { range: "1-2cm", min: 1, max: 2 },
    { range: "2-3cm", min: 2, max: 3 },
    { range: "3-4cm", min: 3, max: 4 },
    { range: "4+cm", min: 4, max: Infinity },
  ].map(b => ({
    name: b.range,
    count: analyses.filter(a => a.tumor_size && a.tumor_size >= b.min && a.tumor_size < b.max).length,
  }));

  // Monthly trend
  const monthMap: Record<string, number> = {};
  analyses.forEach(a => {
    const key = format(parseISO(a.created_at), "yyyy-MM");
    monthMap[key] = (monthMap[key] || 0) + 1;
  });
  const trendData = Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month: format(parseISO(month + "-01"), "MMM yyyy"), scans: count }));

  // Recent activity
  const recentActivity = analyses.slice(0, 10);

  // Alerts
  const alerts = analyses
    .filter(a => (a.stage ?? 0) >= 3 || a.ai_urgency === "urgent")
    .slice(0, 8);

  // Model performance (simulated)
  const modelMetrics = [
    { label: "Accuracy", value: "94.2%", icon: CheckCircle },
    { label: "Precision", value: "91.8%", icon: TrendingUp },
    { label: "Recall", value: "93.5%", icon: BarChart3 },
    { label: "F1 Score", value: "92.6%", icon: Shield },
  ];

  const cardAnim = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07 } }),
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-6 pt-24 pb-12 space-y-8">
        {/* Title */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-1">Hospital-level analytics overview</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => exportCSV(analyses)}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportPDF(analyses, { total: totalScans, highRisk, avgSize: String(avgTumorSize) })}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        </div>

        {/* ===== 1. Summary Cards ===== */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Total Patients", value: profiles.length, icon: Users, color: "text-medical-blue" },
            { title: "Total Scans", value: totalScans, icon: ScanLine, color: "text-primary" },
            { title: "High-Risk Cases", value: highRisk, icon: AlertTriangle, color: "text-destructive" },
            { title: "Normal Cases", value: normalCases, icon: CheckCircle, color: "text-green-500" },
          ].map((c, i) => (
            <motion.div key={c.title} custom={i} variants={cardAnim} initial="hidden" animate="visible">
              <Card className="border-border/50 bg-card/80 backdrop-blur">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className={`rounded-xl bg-muted p-3 ${c.color}`}>
                    <c.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{c.title}</p>
                    <p className="text-3xl font-bold text-foreground">{c.value}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* ===== 2 & 6. Stage + Risk Distribution ===== */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-border/50 bg-card/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-lg">Cancer Stage Distribution</CardTitle>
              <CardDescription>Breakdown of detected cancer stages</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stageCounts} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, value }) => `${name}: ${value}`}>
                    {stageCounts.map((_, i) => <Cell key={i} fill={STAGE_COLORS[i]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-lg">Risk Level Distribution</CardTitle>
              <CardDescription>Patient risk categorization</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={90} label={({ name, value }) => `${name}: ${value}`}>
                    {riskData.map((_, i) => <Cell key={i} fill={RISK_COLORS[i]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* ===== 3. Tumor Size Analysis ===== */}
        <Card className="border-border/50 bg-card/80 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-lg">Tumor Size Analysis</CardTitle>
            <CardDescription>
              Size distribution across all scans · Average: {avgTumorSize.toFixed(1)} cm
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sizeBuckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* ===== 4. Patient History Trends ===== */}
        <Card className="border-border/50 bg-card/80 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-lg">Scan Trends Over Time</CardTitle>
            <CardDescription>Monthly scan volume</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="scans" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* ===== 5. Model Performance ===== */}
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground mb-4">Model Performance Metrics</h2>
          <p className="text-xs text-muted-foreground mb-3">* Simulated values — no ground-truth labels available</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {modelMetrics.map((m, i) => (
              <motion.div key={m.label} custom={i + 4} variants={cardAnim} initial="hidden" animate="visible">
                <Card className="border-border/50 bg-card/80 backdrop-blur">
                  <CardContent className="flex items-center gap-4 p-6">
                    <div className="rounded-xl bg-muted p-3 text-primary">
                      <m.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{m.label}</p>
                      <p className="text-2xl font-bold text-foreground">{m.value}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ===== 8 & 9. Recent Activity + Alerts ===== */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Activity */}
          <Card className="border-border/50 bg-card/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Clock className="h-5 w-5 text-primary" /> Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-80 overflow-y-auto space-y-3">
              {recentActivity.length === 0 && <p className="text-muted-foreground text-sm">No scans yet.</p>}
              {recentActivity.map(a => (
                <div key={a.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Activity className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {a.tumor_detected ? a.cancer_type || "Tumor Detected" : "Normal Scan"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(parseISO(a.created_at), "MMM d, yyyy h:mm a")}
                      </p>
                    </div>
                  </div>
                  <Badge variant={a.tumor_detected ? "destructive" : "secondary"} className="text-xs">
                    {a.tumor_detected ? `Stage ${a.stage ?? "N/A"}` : "Clear"}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Alerts */}
          <Card className="border-border/50 bg-card/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Bell className="h-5 w-5 text-destructive" /> Alerts & Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-80 overflow-y-auto space-y-3">
              {alerts.length === 0 && <p className="text-muted-foreground text-sm">No high-risk alerts.</p>}
              {alerts.map(a => (
                <div key={a.id} className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
                  <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {a.cancer_type || "Unknown Type"} — Stage {a.stage ?? "N/A"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.tumor_location || "Location N/A"} · {format(parseISO(a.created_at), "MMM d, yyyy")}
                    </p>
                  </div>
                  <Badge variant="destructive" className="ml-auto text-xs shrink-0">
                    {a.ai_urgency === "urgent" ? "URGENT" : "HIGH RISK"}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* ===== 10. Patient Management ===== */}
        <PatientManagement profiles={profiles} analyses={analyses} />
      </main>
    </div>
  );
};

export default AdminDashboard;
