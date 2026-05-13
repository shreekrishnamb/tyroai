import Header from "@/components/Header";
import Warn from "@/components/Warn";
import { motion } from "framer-motion";
import { Brain, Shield, Target, Users } from "lucide-react";

const AboutPage = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-6 pb-24 pt-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-3xl"
        >
          <h1 className="mb-4 text-center font-display text-3xl font-bold text-foreground md:text-4xl">
            About ThyroAI
          </h1>
          <p className="mb-12 text-center text-muted-foreground">
            AI-powered thyroid cancer detection and staging system using ultrasound imaging.
          </p>

          <div className="space-y-8">
            <section className="rounded-2xl border border-border/50 bg-card p-8 shadow-card">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Project Overview</h2>
              <p className="leading-relaxed text-muted-foreground">
                Thyroid cancer is one of the most common endocrine cancers. Traditional diagnosis relies on 
                ultrasound imaging and biopsy interpreted by expert radiologists. ThyroAI leverages deep learning 
                and image processing to automate tumor detection, measure tumor size, predict cancer stage, 
                and provide medical recommendations — all from a single ultrasound image upload.
              </p>
            </section>

            <div className="grid gap-6 sm:grid-cols-2">
              {[
                { icon: Brain, title: "AI-Powered Detection", desc: "CNN-based models (YOLOv8 / U-Net) trained on thyroid ultrasound datasets for accurate tumor localization." },
                { icon: Target, title: "Precision Staging", desc: "Rule-based + ML approach classifies tumors into Stages I–IV based on size and characteristics." },
                { icon: Shield, title: "Medical Guidance", desc: "Stage-appropriate treatment recommendations with clear disclaimers for AI-generated suggestions." },
                { icon: Users, title: "Accessibility", desc: "Designed for remote and rural areas where specialist access is limited. Cost-effective healthcare support." },
              ].map((item, i) => (
                <div key={i} className="rounded-2xl border border-border/50 bg-card p-6 shadow-card">
                  <item.icon className="mb-3 h-8 w-8 text-primary" />
                  <h3 className="mb-2 font-display text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>

            <section className="rounded-2xl border border-border/50 bg-card p-8 shadow-card">
              <h2 className="mb-4 font-display text-xl font-semibold text-foreground">Technology Stack</h2>
              <div className="flex flex-wrap gap-2">
                {["React.js", "TypeScript", "TensorFlow", "OpenCV", "YOLOv8", "U-Net", "Python", "Google Maps API", "jsPDF"].map((tech) => (
                  <span key={tech} className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">
                    {tech}
                  </span>
                ))}
              </div>
            </section>
          </div>
        </motion.div>
      </main>
      <Warn/>
    </div>
  );
};

export default AboutPage;
