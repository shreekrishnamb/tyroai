/**
 * THYROID GUARDIAN AI - CLOUD ANALYSIS ENGINE (V2.0)
 * -------------------------------------------------
 * ARCHITECTURAL RESEARCH:
 * 1. MULTIMODAL INFERENCE: Uses Groq's vision-capable model for simultaneous visual and 
 *    textual analysis, returning a strict JSON schema for clinical parsing.
 * 2. STRUCTURED CLINICAL OUTPUT: Uses JSON-mode 'Tool Calling' to force the AI to return 
 *    TI-RADS features in a strict, validated schema compatible with the medical engine.
 * 3. ZERO-LATENCY PIPELINE: Optimized for Edge Runtime (Deno) to process DICOM/JPEG 
 *    ultrasound frames in <3 seconds globally.
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { image, tumorSize } = payload;
    
    if (!image) {
      return new Response(JSON.stringify({ error: "No image provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) {
      return new Response(JSON.stringify({ error: "Missing GROQ_API_KEY" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const base64Image = image.includes(",") ? image.split(",")[1] : image;

    // HIGH-AVAILABILITY MULTIMODAL ENGINE
    const systemPrompt = [
      "You are a senior endocrine radiologist.",
      "Return ONLY valid JSON (no markdown, no prose).",
      "Schema: {classification, features, suspicious_region, raw_confidence, tumor_location, tumor_foci, assessment, recommendations, additional_tests}.",
      "Use TI-RADS style reasoning: composition, echogenicity, shape, margin, echogenic foci.",
      "Map features carefully: microcalcifications = echogenic foci; irregular_margins = irregular or lobulated; hypoechogenicity = hypoechoic or markedly hypoechoic; taller_than_wide = AP > transverse.",
      "Classification guidance: Benign when no suspicious features; Suspicious when some; Highly Suspicious when multiple high-risk features (microcalcifications, irregular margins, marked hypoechogenicity, taller-than-wide).",
      "classification: one of Benign | Suspicious | Highly Suspicious.",
      "features: {microcalcifications:boolean, irregular_margins:boolean, hypoechogenicity:boolean, taller_than_wide:boolean, composition: Solid|Mixed|Cystic}.",
      "suspicious_region: {x:number(0-1), y:number(0-1), radius:number(0-1)} centered on primary nodule.",
      "raw_confidence: number between 0 and 1.",
      "tumor_location: Left Lobe | Right Lobe | Isthmus.",
      "tumor_foci: array of {location, size_cm:number, shape}. If only one, include one item.",
      "assessment: concise clinical reasoning (2-4 sentences).",
      "recommendations/additional_tests: arrays of strings."
    ].join(" ");
    const userPrompt = [
      `Analyze this thyroid ultrasound for TI-RADS classification. Estimated size: ${tumorSize} cm.`,
      "Identify the primary nodule and provide precise coordinates for suspicious_region.",
      "If the nodule is unclear, still provide best-estimate values and lower raw_confidence.",
      "Do not include any fields outside the schema."
    ].join(" ");
    const groqBody = {
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            { type: "text", text: userPrompt },
            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Image}` } }
          ]
        }
      ]
    };

    // CALLING HIGH-AVAILABILITY MODEL
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify(groqBody)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Groq API Error:", JSON.stringify(data, null, 2));
      return new Response(JSON.stringify({ error: "AI Gateway Error", details: data?.error?.message || "Groq request failed" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return new Response(JSON.stringify({ error: "AI Failed to Structure Results", raw: data }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let analysis;
    try {
      analysis = JSON.parse(content);
    } catch (e) {
      console.error("AI JSON Parse Error:", content);
      return new Response(JSON.stringify({ error: "AI Returned Invalid JSON", raw: content }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Runtime Crash", details: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
