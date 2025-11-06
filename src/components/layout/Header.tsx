import { Button } from "@/components/ui/button";
import { User, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Profile } from "@/types/profile";
import schoolLogo from "@/assets/school-logo.png";
import schoolLogoDark from "@/assets/school-logo-dark.png";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface HeaderProps {
  profile: Profile | null;
}

export const Header = ({ profile }: HeaderProps) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Chyba",
        description: "Nepodařilo se odhlásit",
        variant: "destructive",
      });
    } else {
      toast({
        title: "Odhlášení úspěšné",
        description: "Byli jste úspěšně odhlášeni",
      });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="bg-background/80 backdrop-blur-sm border-b border-border/50 sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="h-24 w-48 flex items-center justify-center relative z-10">
            <img 
              src={schoolLogo} 
              alt="Logo školy" 
              className="h-30 w-auto object-contain max-w-full dark:hidden" 
            />
            <img 
              src={schoolLogoDark} 
              alt="Logo školy" 
              className="h-30 w-auto object-contain max-w-full hidden dark:block" 
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {profile ? (
            <>
              <Button variant="outline" onClick={handleLogout} className="flex items-center gap-2">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t("header.logout")}</span>
              </Button>

              <Button 
                variant="ghost" 
                onClick={() => navigate('/profile')}
                className="flex items-center gap-2 pl-2 border-l border-border h-auto p-2"
              >
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                    {profile.full_name ? getInitials(profile.full_name) : <User className="h-4 w-4" />}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-sm font-medium">
                    {profile.full_name || "Uživatel"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {profile.role === "admin" ? "Administrátor" : profile.role === "teacher" ? "Učitel" : "Student"}
                  </span>
                </div>
              </Button>
            </>
          ) : (
            <Button onClick={() => navigate('/login')} className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span>{t("header.login")}</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};