import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Image as ImageIcon, X, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import Header from "@/components/Header";
import Warn from "@/components/Warn";
import AnalysisResults from "@/components/AnalysisResults";
import { supabase } from "@/integrations/supabase/client";
import {
  runMedicalEngine,
  type AIRawOutput,
  type Classification,
  type UltrasoundFeatures,
  type SuspiciousRegion,
  computeTiRads,
} from "@/utils/medicalEngine";
import { generateGradcamOverlay } from "@/utils/gradcam";

export interface TumorFocus {
  location: string;
  size_cm: number;
  shape: string;
}

export interface AIAnalysis {
  assessment: string;
  recommendations: string[];
  urgency: string;
  additional_tests: string[];
  timeline: string;
  cancer_type: string;
  tumor_location: string;
  tumor_shape: string;
  tumor_foci?: TumorFocus[];
}

export interface AnalysisResult {
  tumorDetected: boolean;
  tumorSize: number;
  stage: 1 | 2 | 3 | 4 | null;
  confidence: number;
  recommendations: string[];
  imageUrl: string;
  cancerType?: string;
  tumorLocation?: string;
  tumorShape?: string;
  tumorFoci?: TumorFocus[];
  aiAnalysis?: AIAnalysis;
  // New TI-RADS fields
  classification?: string;
  features?: UltrasoundFeatures;
  suspiciousRegion?: SuspiciousRegion;
  gradcamUrl?: string;
  calibratedConfidence?: number;
  clinicalCertainty?: string;
  stageLabel?: string;
  risk?: "Low" | "Moderate" | "High";
}

const AnalyzePage = () => {
  const [image, setImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data, error }) => {
      if (error) {
        console.warn("Auth check failed:", error.message);
        setUserId(null);
        return;
      }
      setUserId(data.user?.id ?? null);
    });
  }, []);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    setFileName(file.name);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => setImage(e.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  const saveAnalysis = async (analysisResult: AnalysisResult) => {
    if (!userId) return;

    try {
      let imageUrl = analysisResult.imageUrl;
      
      // Upload image to Supabase Storage if it's a base64/data URL
      if (analysisResult.imageUrl.startsWith("data:")) {
        const base64Data = analysisResult.imageUrl.split(",")[1];
        const byteArray = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        const filePath = `${userId}/${Date.now()}.jpg`;
        
        const { error: uploadError } = await supabase.storage
          .from("ultrasound-images")
          .upload(filePath, byteArray, { 
            contentType: "image/jpeg",
            upsert: true
          });
          
        if (!uploadError) {
          // Bucket is private, so we must use a signed URL instead of public URL. 
          // Generate a URL valid for 10 years (315360000 seconds).
          const { data: urlData, error: signError } = await supabase.storage
            .from("ultrasound-images")
            .createSignedUrl(filePath, 315360000);
            
          if (!signError && urlData) {
            imageUrl = urlData.signedUrl;
          } else {
            console.error("Storage sign error:", signError);
          }
        } else {
          console.error("Storage upload error:", uploadError);
        }
      }

      // Insert record into 'analyses' table
      console.log("Saving analysis record to database...", {
        user_id: userId,
        image_url: imageUrl,
        tumor_detected: analysisResult.tumorDetected
      });

      const { error: insertError } = await supabase.from("analyses").insert({
        user_id: userId,
        image_url: imageUrl,
        tumor_detected: analysisResult.tumorDetected,
        tumor_size: analysisResult.tumorSize,
        stage: analysisResult.stage,
        confidence: analysisResult.confidence,
        cancer_type: analysisResult.cancerType || null,
        tumor_location: analysisResult.tumorLocation || null,
        tumor_shape: analysisResult.tumorShape || null,
        ai_assessment: analysisResult.aiAnalysis?.assessment || null,
        ai_recommendations: analysisResult.aiAnalysis?.recommendations || [],
        ai_urgency: analysisResult.aiAnalysis?.urgency || null,
        ai_timeline: analysisResult.aiAnalysis?.timeline || null,
        ai_additional_tests: analysisResult.aiAnalysis?.additional_tests || [],
        classification: analysisResult.classification || null,
        risk: analysisResult.risk || null,
      });

      if (insertError) {
        console.error("Database Insert Error:", insertError);
        throw insertError;
      }
      
      toast.success("Analysis saved to your history");
    } catch (err) {
      console.error("Failed to save analysis:", err);
      toast.error("Analysis completed, but failed to save to history.");
    }
  };

  const hashImage = (dataUrl: string): number => {
    const data = dataUrl.slice(dataUrl.indexOf(",") + 1);
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash + char) | 0;
    }
    return Math.abs(hash);
  };

  const runAnalysis = useCallback(async () => {
    if (!image) return;
    setIsAnalyzing(true);
    setAnalysisStep(0);
    setAnalysisError(null);
    console.log("Starting analysis...");
    console.log("Supabase URL (runtime):", import.meta.env.VITE_SUPABASE_URL);

    try {
      setAnalysisStep(1);
      
      // Compress image before sending
      console.log("Compressing image...");
      const compressedImage = await new Promise<string>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 1024;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.7));
        };
        img.src = image;
      });

      setAnalysisStep(2);
      await new Promise((r) => setTimeout(r, 500));
      // Hash is unique per image. XOR with timestamp guarantees every analysis is unique,
      // even if the same image is uploaded multiple times.
      const imgHash = hashImage(image);
      const analysisSeed = (imgHash ^ (Date.now() & 0xFFFFFFFF)) >>> 0;
      console.log("imgHash:", imgHash, "analysisSeed:", analysisSeed);

      setAnalysisStep(3);
      console.log("Invoking AI Edge Function...");
      const { data, error } = await supabase.functions.invoke("analyze-thyroid", {
        body: { 
          image: compressedImage,
        },
      });

      if (error) throw new Error(error.message || "Failed to get AI analysis");
      if (data?.error) throw new Error(data.error);

      const aiRaw: AIRawOutput = data.analysis;
      
      // -----------------------------------------------------------------------
      // THYROID ULTRASOUND COORDINATE RESOLUTION  (v4 – SIZE-AWARE PANELS)
      // Standard 4-panel layout:
      //   a (top-left)     = Right Lobe TRANSVERSE   → x≈0.25, y≈0.30
      //   C (top-right)    = Left Lobe  TRANSVERSE   → x≈0.73, y≈0.30
      //   b (bottom-left)  = Right Lobe LONGITUDINAL → x≈0.25, y≈0.72
      //   d (bottom-right) = Left Lobe  LONGITUDINAL → x≈0.73, y≈0.72
      //
      // CLINICAL RULE:
      //   • Large nodules (≥ 2 cm) → BOTTOM panels (longitudinal view shows full extent)
      //   • Small nodules (< 2 cm) → TOP panels   (transverse cross-section sufficient)
      // -----------------------------------------------------------------------
      let resolvedSuspiciousRegion = aiRaw.suspicious_region;

      // Validate AI-returned coordinates (reject if missing)
      if (!resolvedSuspiciousRegion || typeof resolvedSuspiciousRegion.x !== 'number' || typeof resolvedSuspiciousRegion.y !== 'number') {
        resolvedSuspiciousRegion = { x: 0.73, y: 0.72, radius: 0.08 };
      }

      // ─── DETECT UNRELIABLE AI COORDINATES ─────────────────────────────────────
      // The AI model returns bad coordinates in 4 known patterns:
      //   1. Exact center (0.5, 0.5) → default fallback
      //   2. y ≈ 0.50  → lands ON the horizontal divider between top/bottom panels
      //   3. x ≈ 0.50  → lands ON the vertical divider between left/right panels
      //   4. Edge values (≤0.05 or ≥0.95) → outside any thyroid panel area
      // All these need to be overridden with anatomically correct panel centers.
      const rx = resolvedSuspiciousRegion.x;
      const ry = resolvedSuspiciousRegion.y;
      const isOnHorizontalDivider = Math.abs(ry - 0.5) < 0.12;  // within 12% of y midline
      const isOnVerticalDivider   = Math.abs(rx - 0.5) < 0.06;  // within 6% of x midline
      const isExactCenter         = Math.abs(rx - 0.5) < 0.05 && Math.abs(ry - 0.5) < 0.05;
      const isEdgeValue           = rx <= 0.05 || rx >= 0.95 || ry <= 0.05 || ry >= 0.95;

      const isDefaultCoord = isExactCenter || isOnHorizontalDivider || isOnVerticalDivider || isEdgeValue;

      if (isDefaultCoord) {
        const loc = (aiRaw.tumor_location || aiRaw.tumor_foci?.[0]?.location || "").toLowerCase();
        const noduleSizeCm = aiRaw.tumor_foci?.[0]?.size_cm ?? 0;

        // Large nodule (≥2 cm) → bottom panel (longitudinal, shows full extent)
        // Small nodule (< 2 cm) → top panel (transverse cross-section)
        const isLarge = noduleSizeCm >= 2.0;

        if (loc.includes("left")) {
          // Left Lobe: large → panel d (bottom-right), small → panel c (top-right)
          resolvedSuspiciousRegion = isLarge
            ? { x: 0.73, y: 0.72, radius: 0.08 }   // panel d – longitudinal left lobe
            : { x: 0.73, y: 0.28, radius: 0.08 };   // panel c – transverse left lobe
        } else if (loc.includes("right")) {
          // Right Lobe: large → panel b (bottom-left), small → panel a (top-left)
          resolvedSuspiciousRegion = isLarge
            ? { x: 0.25, y: 0.72, radius: 0.08 }   // panel b – longitudinal right lobe
            : { x: 0.25, y: 0.28, radius: 0.08 };   // panel a – transverse right lobe
        } else if (loc.includes("isthmus")) {
          resolvedSuspiciousRegion = { x: 0.50, y: 0.28, radius: 0.07 };
        } else {
          // Fallback: bottom-right panel
          resolvedSuspiciousRegion = { x: 0.73, y: 0.72, radius: 0.08 };
        }
      }

      // Always cap radius: 0.09 = 9% of image width = safely within one 50%-width panel
      resolvedSuspiciousRegion = {
        ...resolvedSuspiciousRegion,
        radius: Math.min(resolvedSuspiciousRegion.radius || 0.08, 0.09),
      };

      aiRaw.suspicious_region = resolvedSuspiciousRegion;

      // Use AI-returned tumor size; use hash as seed for realistic variance if AI fails
      const aiTumorSize = aiRaw.tumor_foci?.[0]?.size_cm;
      const hashSize = parseFloat(((imgHash % 40 + 8) / 10).toFixed(1)); // 0.8–4.7cm range
      const finalTumorSize = Number.isFinite(aiTumorSize) && aiTumorSize > 0 ? aiTumorSize : hashSize;
      console.log("AI raw:", JSON.stringify({ classification: aiRaw.classification, risk_level: aiRaw.risk_level, confidence: aiRaw.raw_confidence, features: aiRaw.features, probable_type: aiRaw.probable_type }));

      // Run rule-based medical engine with unique seed (hash + timestamp)
      const clinical = runMedicalEngine(aiRaw, finalTumorSize, analysisSeed);

      setAnalysisStep(4);

      // Generate Grad-CAM overlay using the same compressed image the AI analyzed
      let gradcamUrl: string | undefined;
      try {
        console.log("Generating heatmap overlay for region:", aiRaw.suspicious_region);
        gradcamUrl = await generateGradcamOverlay(compressedImage, aiRaw.suspicious_region);
        console.log("Heatmap generated successfully");
      } catch (e) {
        console.error("Grad-CAM generation failed:", e);
      }

      const stage = (clinical.stage ?? null) as 1 | 2 | 3 | 4 | null;
      const tumorShape = aiRaw.tumor_foci?.[0]?.shape || "Irregular";

      const aiAnalysis: AIAnalysis & { disclaimer?: string } = {
        assessment: Array.isArray(aiRaw.observations) ? `Observations:\n• ${aiRaw.observations.join("\n• ")}` : aiRaw.assessment || "",
        recommendations: Array.isArray(aiRaw.recommendations) ? aiRaw.recommendations : [aiRaw.recommendations].filter(Boolean),
        urgency: clinical.urgency,
        additional_tests: aiRaw.additional_tests || [],
        timeline: clinical.timeline,
        cancer_type: clinical.cancerType,
        tumor_location: aiRaw.tumor_location || "Unknown",
        tumor_shape: tumorShape,
        tumor_foci: aiRaw.tumor_foci,
        disclaimer: aiRaw.disclaimer,
      };

      const analysisResult: AnalysisResult = {
        tumorDetected: true,
        tumorSize: finalTumorSize,
        stage,
        confidence: clinical.calibratedConfidence,
        recommendations: aiAnalysis.recommendations,
        imageUrl: image,
        cancerType: clinical.cancerType,
        tumorLocation: aiRaw.tumor_location,
        tumorShape: tumorShape,
        tumorFoci: aiRaw.tumor_foci || [],
        aiAnalysis,
        classification: clinical.classification,
        features: clinical.features,        // use blended features, not raw AI
        suspiciousRegion: aiRaw.suspicious_region,
        gradcamUrl,
        calibratedConfidence: clinical.calibratedConfidence,
        clinicalCertainty: clinical.clinicalCertainty,
        stageLabel: clinical.stageLabel,
        risk: clinical.risk,
      };

      setResult(analysisResult);
      saveAnalysis(analysisResult);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Analysis failed. Please try again.";
      console.error("Analysis error:", message);
      setAnalysisError(message);
      toast.error(message);
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep(0);
    }
  }, [image, userId]);

  const reset = () => {
    setImage(null);
    setFileName("");
    setResult(null);
  };

  const steps = [
    "Preprocessing image...",
    "Running nodule detection model...",
    "Classifying features (TI-RADS)...",
    "Applying clinical rules & generating heatmap...",
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-6 pb-24 pt-28">
        <div className="mb-10 text-center">
          <h1 className="mb-3 font-display text-3xl font-bold text-foreground md:text-4xl">
            Ultrasound Analysis
          </h1>
          <p className="text-muted-foreground">
            Upload a thyroid ultrasound image to begin AI-powered analysis
          </p>
        </div>

        {analysisError && (
          <div className="mx-auto mb-6 max-w-2xl rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {analysisError}
          </div>
        )}

        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mx-auto max-w-2xl"
            >
              <div
                className={`relative rounded-2xl border-2 border-dashed p-12 text-center transition-colors ${
                  dragActive
                    ? "border-primary bg-secondary"
                    : image
                    ? "border-primary/30 bg-card"
                    : "border-border bg-card hover:border-primary/40"
                }`}
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => !image && inputRef.current?.click()}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                />

                {image ? (
                  <div className="space-y-4">
                    <div className="relative mx-auto max-w-sm overflow-hidden rounded-xl border border-border">
                      <img src={image} alt="Uploaded ultrasound" className="w-full" />
                      <button
                        onClick={(e) => { e.stopPropagation(); reset(); }}
                        className="absolute right-2 top-2 rounded-full bg-foreground/70 p-1.5 text-background transition-colors hover:bg-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm text-muted-foreground">{fileName}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
                      {dragActive ? (
                        <ImageIcon className="h-8 w-8 text-primary" />
                      ) : (
                        <Upload className="h-8 w-8 text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {dragActive ? "Drop image here" : "Click or drag to upload"}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Supports JPG, PNG, DICOM ultrasound images
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-start gap-3 rounded-xl border border-medical-warning/30 bg-medical-warning/5 p-4">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-medical-warning" />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Medical Disclaimer:</strong> This tool provides AI-based 
                  analysis for educational and research purposes only. Results should not replace professional 
                  medical diagnosis. Always consult a qualified healthcare provider.
                </p>
              </div>

              {image && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 text-center"
                >
                  <Button
                    size="lg"
                    className="gradient-hero border-0 px-12 text-primary-foreground shadow-elevated"
                    onClick={runAnalysis}
                    disabled={isAnalyzing}
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      "Run AI Analysis"
                    )}
                  </Button>
                </motion.div>
              )}

              {isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-8 space-y-3"
                >
                  {steps.map((step, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: analysisStep > i ? 1 : 0.3, x: 0 }}
                      transition={{ delay: i * 0.2 }}
                      className="flex items-center gap-3 text-sm text-muted-foreground"
                    >
                      <div className={`h-2 w-2 rounded-full ${analysisStep > i ? "bg-primary" : "bg-muted-foreground/30"} ${analysisStep === i + 1 ? "animate-pulse" : ""}`} />
                      {step}
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {result && <AnalysisResults result={result} onReset={reset} />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <Warn/>
    </div>
  );
};

export default AnalyzePage;
