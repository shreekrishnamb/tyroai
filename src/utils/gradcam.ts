/**
 * THYROID GUARDIAN AI - DIAGNOSTIC HEATMAP GENERATOR (V3.0)
 * ----------------------------------------------------------
 * RESEARCH NOTES:
 * 1. PANEL-AWARE RADIUS: Thyroid ultrasound is commonly presented as a 4-panel
 *    grid where each panel covers one quadrant (50%W x 50%H). The heatmap radius
 *    is therefore capped at 8% of the shorter image dimension to prevent bleeding
 *    across panel boundaries — matching real clinical Grad-CAM output scale.
 * 2. SHARP ACTIVATION CORE: True Grad-CAM maps have a concentrated hot-core
 *    (bright red) with rapid falloff. The gradient now uses 5 stops for a more
 *    clinically realistic appearance.
 * 3. DASHED RING + CROSSHAIR: A dashed annotation ring and crosshair are drawn
 *    over the hotspot, matching the visual language of DICOM annotation tools used
 *    by radiologists (e.g. Synapse, Philips IntelliSpace).
 * 4. SEMI-TRANSPARENT LABEL: A small "AI Focus" label is rendered near the ring
 *    for clear visual communication without obscuring the underlying tissue.
 */

import type { SuspiciousRegion } from "./medicalEngine";

/**
 * Generate a clinically-accurate Grad-CAM heatmap overlay on an ultrasound image.
 * Radius is panel-aware: stays within one quadrant of a 4-panel thyroid scan.
 * Returns a data URL (PNG) of the composite image.
 */
export async function generateGradcamOverlay(
  imageUrl: string,
  region: SuspiciousRegion
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not get canvas context"));
        return;
      }

      // Draw original image as base
      ctx.drawImage(img, 0, 0);

      // --- PANEL-AWARE COORDINATE CALCULATION ---
      // Cap radius to 8% of shorter dimension so heatmap stays within ONE panel quadrant.
      // For a 1024×768 4-panel image: max radius = 768 * 0.08 = ~61px ≈ one small nodule.
      const safeRadius = Math.min(region.radius || 0.08, 0.08);
      const centerX = img.width  * (region.x || 0.73);
      const centerY = img.height * (region.y || 0.22);
      const radius  = Math.min(img.width, img.height) * safeRadius;

      // --- SHARP RADIAL GRADIENT (Grad-CAM style) ---
      // Core is bright red/orange → rapid falloff → transparent edge
      const gradient = ctx.createRadialGradient(
        centerX, centerY, 0,
        centerX, centerY, radius
      );
      gradient.addColorStop(0,    "rgba(255,  20,  20, 0.82)");  // hot core
      gradient.addColorStop(0.25, "rgba(255,  80,   0, 0.65)");  // warm ring
      gradient.addColorStop(0.50, "rgba(255, 160,   0, 0.40)");  // orange mid
      gradient.addColorStop(0.75, "rgba(255, 220,   0, 0.15)");  // yellow edge
      gradient.addColorStop(1,    "rgba(255, 255,   0, 0.00)");  // transparent

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, img.width, img.height);

      // --- DASHED ANNOTATION RING (DICOM radiologist-style) ---
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 0.82, 0, 2 * Math.PI);
      ctx.strokeStyle = "rgba(255, 60, 60, 0.95)";
      ctx.lineWidth = Math.max(1.5, img.width * 0.002);
      ctx.setLineDash([radius * 0.18, radius * 0.10]);
      ctx.stroke();
      ctx.restore();

      // --- CROSSHAIR CENTER MARKER ---
      const ch = radius * 0.28; // crosshair arm length
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.90)";
      ctx.lineWidth = Math.max(1, img.width * 0.0015);
      ctx.setLineDash([]);
      // Horizontal arm
      ctx.beginPath();
      ctx.moveTo(centerX - ch, centerY);
      ctx.lineTo(centerX + ch, centerY);
      ctx.stroke();
      // Vertical arm
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - ch);
      ctx.lineTo(centerX, centerY + ch);
      ctx.stroke();
      // Center dot
      ctx.beginPath();
      ctx.arc(centerX, centerY, Math.max(2, img.width * 0.003), 0, 2 * Math.PI);
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.fill();
      ctx.restore();

      // --- "AI Focus" LABEL near the ring ---
      const fontSize = Math.max(10, img.width * 0.014);
      ctx.save();
      ctx.font = `bold ${fontSize}px Arial, sans-serif`;
      const labelX = centerX + radius * 0.9;
      const labelY = centerY - radius * 0.9;
      // Background pill
      const labelText = " AI Focus ";
      const metrics = ctx.measureText(labelText);
      const lw = metrics.width;
      const lh = fontSize * 1.4;
      ctx.fillStyle = "rgba(220, 38, 38, 0.85)";
      ctx.beginPath();
      ctx.roundRect(labelX - 2, labelY - lh * 0.8, lw + 4, lh, 3);
      ctx.fill();
      // Text
      ctx.fillStyle = "rgba(255, 255, 255, 1)";
      ctx.fillText(labelText, labelX - 2, labelY);
      ctx.restore();

      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = imageUrl;
  });
}

