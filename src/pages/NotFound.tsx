import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Activity, Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl gradient-hero">
          <Activity className="h-10 w-10 text-primary-foreground" />
        </div>
        <h1 className="mb-2 font-display text-6xl font-bold text-foreground">404</h1>
        <p className="mb-2 text-xl font-semibold text-foreground">Page Not Found</p>
        <p className="mb-8 text-sm text-muted-foreground">
          The page <code className="rounded bg-secondary px-1.5 py-0.5 text-xs">{location.pathname}</code> doesn't exist.
        </p>
        <div className="flex justify-center gap-3">
          <Link to="/">
            <Button className="gradient-hero border-0 text-primary-foreground">
              <Home className="mr-2 h-4 w-4" /> Go Home
            </Button>
          </Link>
          <Button variant="outline" onClick={() => window.history.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;
