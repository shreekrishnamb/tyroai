import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronRight, Upload, BarChart3, History, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";

const STEPS = [
  { icon: Upload, title: "Upload Ultrasound", description: "Start by uploading a thyroid ultrasound image on the Analyze page for AI-powered analysis." },
  { icon: BarChart3, title: "View Results", description: "Get detailed AI analysis including tumor detection, staging, and recommendations." },
  { icon: History, title: "Track History", description: "All your past analyses are saved. Filter, search, and compare them anytime." },
  { icon: FileDown, title: "Download Reports", description: "Generate PDF reports of your analyses to share with healthcare providers." },
];

const OnboardingTour = () => {
  const [show, setShow] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const seen = localStorage.getItem("thyroai-onboarding-done");
    if (!seen) setShow(true);
  }, []);

  const dismiss = () => {
    setShow(false);
    localStorage.setItem("thyroai-onboarding-done", "true");
  };

  if (!show) return null;

  const current = STEPS[step];
  const Icon = current.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/40 backdrop-blur-sm px-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative w-full max-w-sm rounded-2xl border border-border/50 bg-card p-8 shadow-elevated"
        >
          <button onClick={dismiss} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>

          <div className="mb-6 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl gradient-hero">
              <Icon className="h-7 w-7 text-primary-foreground" />
            </div>
          </div>

          <h2 className="mb-2 text-center font-display text-lg font-bold text-foreground">{current.title}</h2>
          <p className="mb-6 text-center text-sm text-muted-foreground">{current.description}</p>

          <div className="mb-4 flex justify-center gap-1.5">
            {STEPS.map((_, i) => (
              <div key={i} className={`h-1.5 w-6 rounded-full transition-colors ${i === step ? "bg-primary" : "bg-border"}`} />
            ))}
          </div>

          <div className="flex justify-between">
            <Button variant="ghost" size="sm" onClick={dismiss}>Skip</Button>
            {step < STEPS.length - 1 ? (
              <Button size="sm" className="gradient-hero border-0 text-primary-foreground" onClick={() => setStep(step + 1)}>
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            ) : (
              <Button size="sm" className="gradient-hero border-0 text-primary-foreground" onClick={dismiss}>
                Get Started
              </Button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default OnboardingTour;
