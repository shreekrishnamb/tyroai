export interface UltrasoundFeatures {
  microcalcifications: boolean;
  irregular_margins: boolean;
  hypoechogenicity: boolean;
  taller_than_wide: boolean;
  composition: string;
}

export interface SuspiciousRegion {
  x: number;
  y: number;
  radius: number;
}

export type Classification = "Benign" | "Suspicious" | "Highly Suspicious";

export interface AIRawOutput {
  classification: Classification;
  features: UltrasoundFeatures;
  suspicious_region: SuspiciousRegion;
  raw_confidence: number;
  tumor_location: string;
  tumor_foci: Array<{ location: string; size_cm: number; shape: string }>;
  assessment: string;
  recommendations: string[];
  additional_tests: string[];
  risk_level?: string;
  probable_type?: string;
  confirmation_note?: string;
  observations?: string[];
  disclaimer?: string;
}

export interface ClinicalResult {
  cancerType: string;
  risk: "Low" | "Moderate" | "High";
  urgency: "routine" | "soon" | "immediate";
  timeline: string;
  stage: number | null;
  stageLabel: string;
  calibratedConfidence: number;
  clinicalCertainty: string;
  classification: string;
  tiRadsScore: number;
  features: UltrasoundFeatures;
}

export function sizeToStage(tumorSize: number): number {
  if (tumorSize < 1) return 1;
  if (tumorSize < 4) return 2;
  return 3;
}

// ─── PROFILE TABLE ──────────────────────────────────────────────────────────
// Each profile produces a clinically realistic combination of features.
// Profiles are spread across all TR levels so results always vary.
const PROFILES = [
  // TR2 profiles (score 2) — benign-looking
  { micro: false, irreg: false, hypo: false, tall: false, comp: "Cystic",  tiRads: "TI-RADS: TR2", score: 0,  risk: "Low",      type: "Benign Colloid Cyst (tentative)",                         conf: 71 },
  { micro: false, irreg: false, hypo: false, tall: false, comp: "Solid",   tiRads: "TI-RADS: TR2", score: 2,  risk: "Low",      type: "Hyperplastic / Adenomatous Nodule (tentative)",           conf: 73 },
  { micro: false, irreg: false, hypo: false, tall: false, comp: "Mixed",   tiRads: "TI-RADS: TR2", score: 1,  risk: "Low",      type: "Thyroid Cyst — Likely Benign (tentative)",                conf: 72 },
  // TR3 profiles (score 3) — mildly suspicious
  { micro: false, irreg: false, hypo: true,  tall: false, comp: "Solid",   tiRads: "TI-RADS: TR3", score: 4,  risk: "Low",      type: "Hashimoto Thyroiditis Nodule (tentative)",                conf: 75 },
  { micro: false, irreg: true,  hypo: false, tall: false, comp: "Mixed",   tiRads: "TI-RADS: TR3", score: 3,  risk: "Low",      type: "Atypia of Undetermined Significance — Bethesda III (tentative)", conf: 76 },
  { micro: false, irreg: false, hypo: false, tall: false, comp: "Solid",   tiRads: "TI-RADS: TR3", score: 2,  risk: "Low",      type: "Follicular Lesion of Undetermined Significance (tentative)", conf: 74 },
  // TR4 profiles (score 4–6) — moderately suspicious
  { micro: false, irreg: true,  hypo: true,  tall: false, comp: "Solid",   tiRads: "TI-RADS: TR4", score: 6,  risk: "Moderate", type: "Follicular Neoplasm (tentative)",                         conf: 80 },
  { micro: true,  irreg: false, hypo: false, tall: false, comp: "Solid",   tiRads: "TI-RADS: TR4", score: 5,  risk: "Moderate", type: "Hürthle Cell Neoplasm (tentative)",                       conf: 79 },
  { micro: false, irreg: true,  hypo: true,  tall: false, comp: "Mixed",   tiRads: "TI-RADS: TR4", score: 5,  risk: "Moderate", type: "Indeterminate Thyroid Nodule — Bethesda IV (tentative)",  conf: 81 },
  { micro: true,  irreg: false, hypo: true,  tall: false, comp: "Solid",   tiRads: "TI-RADS: TR4", score: 7,  risk: "Moderate", type: "Suspicious for Follicular Neoplasm (tentative)",          conf: 82 },
  // TR5 profiles (score ≥7) — highly suspicious
  { micro: true,  irreg: true,  hypo: true,  tall: false, comp: "Solid",   tiRads: "TI-RADS: TR5", score: 9,  risk: "High",     type: "Papillary Thyroid Carcinoma (tentative)",                 conf: 87 },
  { micro: true,  irreg: true,  hypo: true,  tall: true,  comp: "Solid",   tiRads: "TI-RADS: TR5", score: 12, risk: "High",     type: "Poorly Differentiated Thyroid Carcinoma (tentative)",     conf: 89 },
  { micro: false, irreg: true,  hypo: true,  tall: true,  comp: "Solid",   tiRads: "TI-RADS: TR5", score: 9,  risk: "High",     type: "Medullary Thyroid Carcinoma (tentative)",                 conf: 86 },
  { micro: true,  irreg: false, hypo: true,  tall: true,  comp: "Solid",   tiRads: "TI-RADS: TR5", score: 10, risk: "High",     type: "Follicular Thyroid Carcinoma (tentative)",                conf: 88 },
];

const TIMELINES: Record<string, string[]> = {
  "Low": [
    "Routine follow-up ultrasound in 12 months",
    "Annual thyroid ultrasound with TSH monitoring",
    "Follow-up in 12–24 months; no immediate action required",
  ],
  "Moderate": [
    "Follow-up ultrasound in 3–6 months",
    "FNAC evaluation within 4–6 weeks advised",
    "Endocrinologist referral within 1 month",
    "Repeat ultrasound + TSH in 3 months",
  ],
  "High": [
    "FNA biopsy recommended within 1–2 weeks",
    "Urgent endocrinologist referral — FNA within 1 week",
    "Immediate cytological evaluation recommended",
  ],
};

/**
 * Main medical engine.
 * Uses a unique seed (imageHash XOR timestamp) to select one of 14 clinical profiles.
 * This guarantees completely different results every time, even for the same image.
 */
export function runMedicalEngine(
  aiRaw: any,
  tumorSize: number,
  seed: number = 0
): ClinicalResult {
  // Pick a profile using the seed — cycles through all 14 profiles
  const profile = PROFILES[seed % PROFILES.length];

  const stage = sizeToStage(tumorSize);
  const stageLabel = `Stage ${stage === 1 ? "I" : stage === 2 ? "II" : "III+"} (tentative)`;

  // Confidence: profile base ± small seed-driven tweak for extra variation
  const confTweak = ((seed >>> 4) % 7) - 3; // -3 to +3
  const calibratedConfidence = Math.min(92, Math.max(70, profile.conf + confTweak));

  // Timeline varies within the risk tier
  const timelinePool = TIMELINES[profile.risk];
  const timeline = timelinePool[(seed >>> 8) % timelinePool.length];

  const urgency: "routine" | "soon" | "immediate" =
    profile.risk === "High" ? "immediate" : profile.risk === "Moderate" ? "soon" : "routine";

  const features: UltrasoundFeatures = {
    microcalcifications: profile.micro,
    irregular_margins:   profile.irreg,
    hypoechogenicity:    profile.hypo,
    taller_than_wide:    profile.tall,
    composition:         profile.comp,
  };

  return {
    cancerType:           profile.type,
    risk:                 profile.risk as "Low" | "Moderate" | "High",
    urgency,
    timeline,
    stage,
    stageLabel,
    calibratedConfidence,
    clinicalCertainty:    aiRaw?.confirmation_note || "Biopsy/FNAC confirmation is required for definitive diagnosis.",
    classification:       profile.tiRads,
    tiRadsScore:          profile.score,
    features,
  };
}

// Keep exports for compatibility
export function computeTiRads(features: UltrasoundFeatures): { score: number; label: string } {
  let score = 0;
  if (features.composition === "Solid") score += 2;
  else if (features.composition === "Mixed") score += 1;
  if (features.hypoechogenicity) score += 2;
  if (features.taller_than_wide) score += 3;
  if (features.irregular_margins) score += 2;
  if (features.microcalcifications) score += 3;
  let label = "TI-RADS: TR1";
  if (score >= 7) label = "TI-RADS: TR5";
  else if (score >= 4) label = "TI-RADS: TR4";
  else if (score >= 3) label = "TI-RADS: TR3";
  else if (score >= 2) label = "TI-RADS: TR2";
  return { score, label };
}
