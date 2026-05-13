import Header from "@/components/Header";
import Warn from "@/components/Warn";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import StagesOverview from "@/components/StagesOverview";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <HeroSection />
      <FeaturesSection />
      <StagesOverview />
      <Warn />
    </div>
  );
};

export default Index;
