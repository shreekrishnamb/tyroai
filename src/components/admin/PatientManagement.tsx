import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Search, User, ChevronRight, X, ScanLine, MapPin, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, AnimatePresence } from "framer-motion";

interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
}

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
}

interface PatientManagementProps {
  profiles: Profile[];
  analyses: AnalysisRow[];
}

const PatientManagement = ({ profiles, analyses }: PatientManagementProps) => {
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<Profile | null>(null);

  const filtered = profiles.filter((p) => {
    const q = search.toLowerCase();
    return (
      (p.full_name?.toLowerCase().includes(q) ?? false) ||
      (p.email?.toLowerCase().includes(q) ?? false)
    );
  });

  const getPatientAnalyses = (userId: string) =>
    analyses.filter((a) => a.user_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at));

  const getHighestStage = (userId: string) => {
    const patientAnalyses = getPatientAnalyses(userId);
    if (patientAnalyses.length === 0) return null;
    return Math.max(...patientAnalyses.map((a) => a.stage ?? 0));
  };

  const patientScans = selectedPatient ? getPatientAnalyses(selectedPatient.id) : [];

  return (
    <>
      <Card className="border-border/50 bg-card/80 backdrop-blur">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <User className="h-5 w-5 text-primary" /> Patient Management
              </CardTitle>
              <CardDescription>{profiles.length} registered patients</CardDescription>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-center">Scans</TableHead>
                  <TableHead className="text-center">Highest Stage</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      No patients found
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((p) => {
                    const scanCount = getPatientAnalyses(p.id).length;
                    const highest = getHighestStage(p.id);
                    return (
                      <TableRow
                        key={p.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedPatient(p)}
                      >
                        <TableCell className="font-medium">
                          {p.full_name || "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {p.email || "—"}
                        </TableCell>
                        <TableCell className="text-center">{scanCount}</TableCell>
                        <TableCell className="text-center">
                          {highest !== null && highest > 0 ? (
                            <Badge
                              variant={highest >= 3 ? "destructive" : "secondary"}
                              className="text-xs"
                            >
                              Stage {highest}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">N/A</span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {format(parseISO(p.created_at), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Patient Detail Dialog */}
      <Dialog open={!!selectedPatient} onOpenChange={(open) => !open && setSelectedPatient(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              {selectedPatient?.full_name || "Unknown Patient"}
            </DialogTitle>
            <DialogDescription>
              {selectedPatient?.email} · Joined {selectedPatient && format(parseISO(selectedPatient.created_at), "MMMM d, yyyy")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="rounded-lg bg-muted px-4 py-2 text-center">
                <p className="text-2xl font-bold text-foreground">{patientScans.length}</p>
                <p className="text-xs text-muted-foreground">Total Scans</p>
              </div>
              <div className="rounded-lg bg-muted px-4 py-2 text-center">
                <p className="text-2xl font-bold text-foreground">
                  {patientScans.filter((s) => s.tumor_detected).length}
                </p>
                <p className="text-xs text-muted-foreground">Tumors Found</p>
              </div>
              <div className="rounded-lg bg-muted px-4 py-2 text-center">
                <p className="text-2xl font-bold text-destructive">
                  {patientScans.filter((s) => (s.stage ?? 0) >= 3).length}
                </p>
                <p className="text-xs text-muted-foreground">High Risk</p>
              </div>
            </div>

            <h3 className="text-sm font-semibold text-foreground">Scan History</h3>
            <ScrollArea className="h-72">
              <AnimatePresence>
                {patientScans.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No scans recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {patientScans.map((scan, i) => (
                      <motion.div
                        key={scan.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex items-start gap-3 rounded-lg border bg-muted/30 px-4 py-3"
                      >
                        {scan.image_url ? (
                          <img
                            src={scan.image_url}
                            alt="Ultrasound"
                            className="h-12 w-12 rounded-md object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-md bg-muted flex items-center justify-center shrink-0">
                            <ScanLine className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground">
                              {scan.tumor_detected ? scan.cancer_type || "Tumor Detected" : "Normal Scan"}
                            </p>
                            <Badge
                              variant={scan.tumor_detected ? "destructive" : "secondary"}
                              className="text-xs"
                            >
                              {scan.tumor_detected ? `Stage ${scan.stage}` : "Clear"}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            <span>{format(parseISO(scan.created_at), "MMM d, yyyy h:mm a")}</span>
                            {scan.tumor_location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" /> {scan.tumor_location}
                              </span>
                            )}
                            {scan.tumor_size && <span>{scan.tumor_size} cm</span>}
                            {scan.confidence && <span>{(scan.confidence * 100).toFixed(0)}% conf.</span>}
                          </div>
                          {scan.ai_assessment && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {scan.ai_assessment}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </AnimatePresence>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PatientManagement;
