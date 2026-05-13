import { motion } from "framer-motion";
import { Upload, Scan, Stethoscope, MapPin, FileText, BarChart3 } from "lucide-react";

const features = [
  {
    icon: Upload,
    title: "Image Upload",
    description: "Upload thyroid ultrasound images in any standard format for instant analysis.",
  },
  {
    icon: Scan,
    title: "Tumor Detection",
    description: "Advanced CNN models detect and localize tumors with bounding region overlay.",
  },
  {
    icon: BarChart3,
    title: "Size Measurement",
    description: "Automated tumor size estimation using calibrated image processing techniques.",
  },
  {
    icon: Stethoscope,
    title: "Cancer Staging",
    description: "Predict cancer stage (I–IV) based on tumor size and characteristics.",
  },
  {
    icon: MapPin,
    title: "Hospital Finder",
    description: "Location-based suggestions for nearby hospitals and oncology centers.",
  },
  {
    icon: FileText,
    title: "Report Generation",
    description: "Generate comprehensive downloadable PDF reports with all findings.",
  },
];

const FeaturesSection = () => {
  return (
    <section className="bg-medical-light py-24">
      <div className="container mx-auto px-6">
        <div className="mb-16 text-center">
          <h2 className="mb-4 font-display text-3xl font-bold text-foreground md:text-4xl">
            Complete Analysis Pipeline
          </h2>
          <p className="mx-auto max-w-lg text-muted-foreground">
            From ultrasound image upload to comprehensive medical report — all in one platform.
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="group rounded-2xl border border-border/50 bg-card p-6 shadow-card transition-shadow hover:shadow-elevated"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary transition-colors group-hover:gradient-hero">
                <feature.icon className="h-6 w-6 text-primary transition-colors group-hover:text-primary-foreground" />
              </div>
              <h3 className="mb-2 font-display text-lg font-semibold text-foreground">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
