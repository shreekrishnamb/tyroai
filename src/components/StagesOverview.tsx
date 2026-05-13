import { motion } from "framer-motion";

const stages = [
  { stage: "I", size: "< 2 cm", color: "bg-medical-stage1", description: "Small, localized tumor. Excellent prognosis with standard treatment." },
  { stage: "II", size: "2–4 cm", color: "bg-medical-stage2", description: "Moderate tumor. May require more extensive treatment plan." },
  { stage: "III", size: "> 4 cm", color: "bg-medical-stage3", description: "Large tumor with possible regional spread. Aggressive treatment needed." },
  { stage: "IV", size: "Advanced", color: "bg-medical-stage4", description: "Advanced metastatic case. Requires comprehensive oncological care." },
];

const StagesOverview = () => {
  return (
    <section className="py-24">
      <div className="container mx-auto px-6">
        <div className="mb-16 text-center">
          <h2 className="mb-4 font-display text-3xl font-bold text-foreground md:text-4xl">
            Cancer Staging System
          </h2>
          <p className="mx-auto max-w-lg text-muted-foreground">
            AI predicts the cancer stage based on tumor size and characteristics.
          </p>
        </div>

        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              className="relative overflow-hidden rounded-2xl border border-border/50 bg-card p-6 shadow-card"
            >
              <div className={`absolute left-0 top-0 h-1 w-full ${s.color}`} />
              <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${s.color} text-lg font-bold text-primary-foreground`}>
                {s.stage}
              </div>
              <p className="mb-1 text-sm font-semibold text-foreground">Stage {s.stage}</p>
              <p className="mb-2 text-xs font-medium text-primary">Tumor: {s.size}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{s.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StagesOverview;
