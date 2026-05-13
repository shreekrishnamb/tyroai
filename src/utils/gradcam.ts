/**
 * THYROID GUARDIAN AI - DIAGNOSTIC HEATMAP GENERATOR
 * -------------------------------------------------
 * IMPLEMENTATION RESEARCH:
 * 1. SALIENCY MAPPING: This utility implements a pseudo-Grad-CAM (Gradient-weighted Class 
 *    Activation Mapping) overlay to visualize the AI's "Attention Area" during analysis.
 * 2. CANVAS SYNCHRONIZATION: Uses off-screen canvas rendering to ensure pixel-perfect 
 *    alignment between the 0-1 normalized AI coordinates and the raw image dimensions.
 * 3. RADIOGRAPHIC OVERLAY: Implements a multi-stop radial gradient with surgical precision 
 *    to highlight suspicious regions without obscuring underlying clinical features.
 */

import type { SuspiciousRegion } from "./medicalEngine";

/**
 * Generate a simulated Grad-CAM heatmap overlay on an ultrasound image.
 * Returns a data URL of the composite image.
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

      // Draw original image
      ctx.drawImage(img, 0, 0);

      // Draw heatmap overlay
      // CALIBRATING SURGICAL FOCUS
      const centerX = img.width * (region.x || 0.5);
      const centerY = img.height * (region.y || 0.5);
      const radius = Math.min(img.width, img.height) * (region.radius || 0.15); // Tighter radius

      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
      gradient.addColorStop(0, "rgba(255, 0, 0, 0.7)");    // Higher core opacity
      gradient.addColorStop(0.3, "rgba(255, 80, 0, 0.5)");
      gradient.addColorStop(0.7, "rgba(255, 200, 0, 0.2)");
      gradient.addColorStop(1, "rgba(255, 255, 0, 0)");

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, img.width, img.height);

      // Add a subtle ring outline
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 0.4, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 60, 60, 0.6)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();

      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = imageUrl;
  });
}
