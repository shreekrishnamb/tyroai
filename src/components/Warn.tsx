import { Activity } from "lucide-react";

const Footer = () => (
  <footer className="border-t border-border bg-card py-10">
    <div className="container mx-auto flex flex-col items-center gap-4 px-6 text-center md:flex-row md:justify-between md:text-left">
      <div className="flex items-center gap-2">
        <Activity className="h-5 w-5 text-primary" />
        <span className="font-display text-sm font-bold text-foreground">ThyroAI</span>
      </div>
      <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
        <strong>Disclaimer:</strong> This system provides AI-based suggestions only and is not a substitute 
        for professional medical diagnosis. Always consult a qualified physician.
      </p>
      <p className="text-xs text-muted-foreground">© 2026 ThyroAI. All rights reserved.</p>
    </div>
  </footer>
);

export default Footer;
