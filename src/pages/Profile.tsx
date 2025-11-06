import { useEffect, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Profile as ProfileType } from "@/types/profile";
import { SidebarProvider } from "@/components/ui/sidebar";
import { ProfileSidebar } from "@/components/profile/ProfileSidebar";
import { ProfileSettings } from "./ProfileSettings";
import { AccountSettings } from "./AccountSettings";
import { ChangePasswordPage } from "./ChangePasswordPage";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export const Profile = () => {
  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/login");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*, classes(name)")
        .eq("user_id", session.user.id)
        .single();

      // Fetch role from user_roles to ensure correct permissions
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (profileData) {
        const merged = { ...(profileData as any), role: roleData?.role || (profileData as any).role || 'student' };
        setProfile(merged as ProfileType);
      }
      setLoading(false);
    };

    fetchProfile();
  }, [navigate]);

  if (loading) {
    return null;
  }

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full bg-background">
        <ProfileSidebar profile={profile} />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b flex items-center justify-between px-4 gap-4 bg-gradient-to-r from-background via-primary/5 to-background backdrop-blur-sm sticky top-0 z-10 shadow-sm">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => navigate("/")}
                className="gap-2 hover:bg-primary/10 hover:text-primary transition-all duration-200 hover:translate-x-[-2px]"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("common.backToMain")}
              </Button>
            </div>
            {profile && (
              <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground">
                <div className="px-3 py-1.5 rounded-full bg-primary/10 text-primary font-medium capitalize">
                  {profile.role}
                </div>
              </div>
            )}
          </header>

          <main className="flex-1 p-6">
            <Routes>
              <Route index element={<Navigate to="settings" replace />} />
              <Route path="settings" element={<ProfileSettings />} />
              <Route path="accounts" element={<AccountSettings />} />
              <Route path="password" element={<ChangePasswordPage />} />
              {profile?.role === 'admin' && (
                <Route 
                  path="admin" 
                  element={<AdminPanel onBack={() => navigate("/profile")} />} 
                />
              )}
            </Routes>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};
