import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Activity, LogOut, History, LayoutDashboard, User, Sun, Moon } from "lucide-react";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { useTheme } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import type { User as SupaUser } from "@supabase/supabase-js";
import MobileNav from "@/components/MobileNav";

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";
  const [user, setUser] = useState<SupaUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const { isAdmin } = useAdminCheck();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-card/80 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-hero">
            <Activity className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display text-lg font-bold text-foreground">ThyroAI</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link to="/" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Home</Link>
          <Link to="/analyze" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Analyze</Link>
          {user && (
            <Link to="/history" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              <History className="h-4 w-4" /> History
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              <LayoutDashboard className="h-4 w-4" /> Dashboard
            </Link>
          )}
          <Link to="/about" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">About</Link>
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title="Toggle theme"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {authLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : user ? (
            <>
              <Link
                to="/profile"
                aria-label="Open profile"
                className="hidden rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:block"
                title="Profile"
              >
                <User className="h-4 w-4" />
              </Link>
              <Button size="sm" variant="outline" onClick={handleLogout} aria-label="Log out">
                <LogOut className="mr-1.5 h-3.5 w-3.5" /> Logout
              </Button>
            </>
          ) : (
            <div className="flex gap-2">
              <Link to="/auth">
                <Button size="sm" variant="outline">Sign In</Button>
              </Link>
              {isHome && (
                <Link to="/analyze">
                  <Button size="sm" className="gradient-hero border-0 text-primary-foreground shadow-card">Start Analysis</Button>
                </Link>
              )}
            </div>
          )}

          <MobileNav isAuthed={!!user} isAdmin={isAdmin} />
        </div>
      </div>
    </header>
  );
};

export default Header;
