import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { User, Mail, Calendar, ScanLine, Lock, Loader2, Save, Download, Trash2, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Warn from "@/components/Warn";

const ProfilePage = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [scanCount, setScanCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/auth"); return; }

      setEmail(user.email || "");
      setCreatedAt(user.created_at);

      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
      if (profile) setFullName(profile.full_name || "");

      const { count } = await supabase.from("analyses").select("id", { count: "exact", head: true });
      setScanCount(count || 0);
      setLoading(false);
    };
    load();
  }, [navigate]);

  const handleSaveName = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id);
      if (error) throw error;
      await supabase.auth.updateUser({ data: { full_name: fullName } });
      toast.success("Name updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast.success("Password changed!");
      setNewPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleReplayTour = () => {
    localStorage.removeItem("thyroai-onboarding-done");
    toast.success("Onboarding tour reset. Refresh to replay.");
    setTimeout(() => window.location.reload(), 800);
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      const { data: analyses } = await supabase.from("analyses").select("*").eq("user_id", user.id);
      const payload = {
        exported_at: new Date().toISOString(),
        user: { id: user.id, email: user.email, created_at: user.created_at },
        profile,
        analyses,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `thyroai-data-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Delete storage objects
      const { data: files } = await supabase.storage.from("ultrasound-images").list(user.id);
      if (files && files.length) {
        await supabase.storage.from("ultrasound-images").remove(files.map((f) => `${user.id}/${f.name}`));
      }
      // Delete analyses + profile (RLS allows delete on analyses; profile delete may be restricted)
      await supabase.from("analyses").delete().eq("user_id", user.id);
      await supabase.auth.signOut();
      toast.success("Your data has been removed. Contact support to fully delete your account.");
      navigate("/");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account data");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto flex items-center justify-center px-6 pb-24 pt-28">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-6 pb-24 pt-28">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-lg">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl gradient-hero">
              <User className="h-7 w-7 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">Your Profile</h1>
          </div>

          {/* Stats */}
          <div className="mb-6 grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-card p-4 shadow-card">
              <ScanLine className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Total Scans</p>
                <p className="text-lg font-bold text-foreground">{scanCount}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-card p-4 shadow-card">
              <Calendar className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Member Since</p>
                <p className="text-sm font-semibold text-foreground">
                  {new Date(createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short" })}
                </p>
              </div>
            </div>
          </div>

          {/* Profile Info */}
          <div className="space-y-6 rounded-2xl border border-border/50 bg-card p-6 shadow-card">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={email} readOnly className="pl-10 bg-muted cursor-not-allowed" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Full Name</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Dr. Jane Smith" className="pl-10" />
                </div>
                <Button onClick={handleSaveName} disabled={saving} size="sm" className="gradient-hero border-0 text-primary-foreground">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <hr className="border-border" />

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Change Password</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 6 chars)" className="pl-10" />
                </div>
                <Button onClick={handleChangePassword} disabled={changingPassword || !newPassword} size="sm" variant="outline">
                  {changingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update"}
                </Button>
              </div>
            </div>
          </div>

          {/* Account & Privacy */}
          <div className="mt-6 space-y-3 rounded-2xl border border-border/50 bg-card p-6 shadow-card">
            <h3 className="font-display text-base font-semibold text-foreground">Account & Privacy</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" size="sm" onClick={handleReplayTour} aria-label="Replay onboarding tour">
                <PlayCircle className="mr-2 h-4 w-4" /> Replay Tour
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportData} disabled={exporting} aria-label="Export my data">
                {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Export My Data
              </Button>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="w-full" aria-label="Delete account data">
                  <Trash2 className="mr-2 h-4 w-4" /> Delete My Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete all your data?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete all your analyses and uploaded ultrasound images, and sign you out.
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteAccount} disabled={deleting}>
                    {deleting ? "Deleting..." : "Yes, delete everything"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </motion.div>
      </main>
      <Warn />
    </div>
  );
};

export default ProfilePage;
