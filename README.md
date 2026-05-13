# 🩺 Thyroid Guardian AI (v2.0)

[![Medical Grade](https://img.shields.io/badge/Clinical-ACR%20TI--RADS-blue.svg)](https://www.acr.org/Clinical-Resources/Reporting-and-Data-Systems/Ti-Rads)
[![AI Engine](https://img.shields.io/badge/AI-Gemini%20Flash-green.svg)](https://deepmind.google/technologies/gemini/)

Thyroid Guardian AI is a high-precision, research-grade diagnostic tool designed to assist clinicians in classifying thyroid nodules using the ACR TI-RADS standards. 

## 🔬 Core Clinical Research
This platform translates advanced AI computer vision into actionable medical insights:
- **TI-RADS Scoring**: Automated classification (Benign to Highly Suspicious) based on morphological features.
- **Diagnostic Heatmaps**: Visualizes the AI's "Attention Area" using surgical-grade saliency mapping.
- **Surgical Guidance**: Provides clinical recommendations and FNA (Biopsy) thresholds based on nodule dimensions.

## 🚀 Key Features
- **Multimodal AI**: Leverages Gemini 2.0 Flash for zero-latency ultrasound frame analysis.
- **Admin Dashboard**: Global diagnostic feed, confidence auditing, and clinical logs.
- **High-Fidelity UI**: Production-grade dashboard with glassmorphism aesthetics and smooth motion transitions.
- **Production-Ready Backend**: Fully synchronized with Supabase for secure patient data management.

## 📁 Technical Architecture
- **Frontend**: Vite + React + TypeScript + TailwindCSS
- **Backend**: Supabase Edge Functions (Deno Runtime)
- **AI Logic**: Multimodal Inference + Rule-Based Medical Engine

## 🛠️ Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/thyroid-guardian-ai.git
cd thyroid-guardian-ai
```

### 2. Configure Environment
Create a `.env` file with your Supabase credentials:
```env
VITE_SUPABASE_URL="your_project_url"
VITE_SUPABASE_PUBLISHABLE_KEY="your_anon_key"
```

### 3. Launch the Dashboard
```bash
npm install
npm run dev
```

---
*Disclaimer: This tool is for educational and research purposes only. Always consult a qualified healthcare provider for medical diagnosis.*
