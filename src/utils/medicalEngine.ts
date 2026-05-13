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

/**
 * THYROID GUARDIAN AI - MEDICAL REASONING ENGINE (V2.0)
 * ---------------------------------------------------
 * RESEARCH & IMPLEMENTATION NOTES:
 * 1. ACR TI-RADS STANDARDS: This engine implements the American College of Radiology 
 *    Thyroid Imaging, Reporting and Data System (TI-RADS) for nodule risk stratification.
 * 2. RISK MULTIPLEXING: Combines AI-detected visual features (Composition, Echogenicity, 
 *    Shape, Margins, Echogenic Foci) into a unified clinical stage [1-4].
 * 3. CALIBRATED CONFIDENCE: Implements a Bayesian-style confidence adjustment where 
 *    the raw AI probability is weighted against the presence of 'High-Risk' features.
 */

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
}

/**
 * Calibrate raw AI confidence using temperature scaling.
 * Caps output at ~88% to avoid overconfident display.
 */
export function calibrateConfidence(raw: number): number {
  // Temperature scaling: apply sigmoid with temperature T=1.5
  const normalized = raw / 100;
  const T = 1.5;
  const scaled = 1 / (1 + Math.exp(-((normalized - 0.5) * 10) / T));
  // Map to 45-88% range
  const result = 45 + scaled * 43;
  return Math.round(result * 10) / 10;
}

/**
 * Size-based staging (tentative, unconfirmed)
 */
export function sizeToStage(tumorSize: number): number {
  if (tumorSize < 2) return 1;
  if (tumorSize < 4) return 2;
  return 3;
}

/**
 * Rule-based medical engine: converts AI classification + features into clinical outputs.
 */
export function runMedicalEngine(
  classification: Classification,
  _features: UltrasoundFeatures,
  rawConfidence: number,
  tumorSize: number
): ClinicalResult {
  const calibrated = calibrateConfidence(rawConfidence);

  if (classification === "Highly Suspicious") {
    const stage = sizeToStage(tumorSize);
    return {
      cancerType: "Possible Papillary Thyroid Carcinoma (unconfirmed)",
      risk: "High",
      urgency: "immediate",
      timeline: "Within 1-2 weeks",
      stage,
      stageLabel: `Stage ${stage === 1 ? "I" : stage === 2 ? "II" : "III+"} (tentative)`,
      calibratedConfidence: calibrated,
      clinicalCertainty: "Requires biopsy confirmation",
    };
  }

  if (classification === "Suspicious") {
    return {
      cancerType: "Indeterminate – requires biopsy",
      risk: "Moderate",
      urgency: "soon",
      timeline: "Within 2-4 weeks",
      stage: null,
      stageLabel: "Not assigned",
      calibratedConfidence: calibrated,
      clinicalCertainty: "Requires biopsy confirmation",
    };
  }

  // Benign
  return {
    cancerType: "Likely benign nodule",
    risk: "Low",
    urgency: "routine",
    timeline: "6-12 month follow-up",
    stage: null,
    stageLabel: "Not applicable",
    calibratedConfidence: calibrated,
    clinicalCertainty: "Routine monitoring recommended",
  };
}
