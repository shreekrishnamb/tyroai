import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, History, LayoutDashboard, User, Home, ScanLine, Info } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";

interface MobileNavProps {
  isAuthed: boolean;
  isAdmin: boolean;
}

const MobileNav = ({ isAuthed, isAdmin }: MobileNavProps) => {
  const [open, setOpen] = useState(false);

  const link = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          aria-label="Open menu"
          className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72">
        <SheetHeader>
          <SheetTitle className="font-display">Menu</SheetTitle>
        </SheetHeader>
        <nav className="mt-6 flex flex-col gap-1">
          <Link to="/" className={link} onClick={() => setOpen(false)}>
            <Home className="h-4 w-4" /> Home
          </Link>
          <Link to="/analyze" className={link} onClick={() => setOpen(false)}>
            <ScanLine className="h-4 w-4" /> Analyze
          </Link>
          {isAuthed && (
            <Link to="/history" className={link} onClick={() => setOpen(false)}>
              <History className="h-4 w-4" /> History
            </Link>
          )}
          {isAuthed && (
            <Link to="/profile" className={link} onClick={() => setOpen(false)}>
              <User className="h-4 w-4" /> Profile
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" className={link} onClick={() => setOpen(false)}>
              <LayoutDashboard className="h-4 w-4" /> Dashboard
            </Link>
          )}
          <Link to="/about" className={link} onClick={() => setOpen(false)}>
            <Info className="h-4 w-4" /> About
          </Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
};

export default MobileNav;
