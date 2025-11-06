import { Shield, Lock, Link, User } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useLanguage } from "@/contexts/LanguageContext";
import { Profile } from "@/types/profile";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";

interface ProfileSidebarProps {
  profile: Profile | null;
}

export function ProfileSidebar({ profile }: ProfileSidebarProps) {
  const { t } = useLanguage();
  const location = useLocation();

  const items = [
    {
      title: t("profile.settings"),
      url: "/profile/settings",
      icon: User,
      show: true,
    },
    {
      title: t("header.linkAccounts"),
      url: "/profile/accounts",
      icon: Link,
      show: true,
    },
    {
      title: t("header.changePassword"),
      url: "/profile/password",
      icon: Lock,
      show: true,
    },
    {
      title: t("header.adminPanel"),
      url: "/profile/admin",
      icon: Shield,
      show: profile?.role === 'admin',
    },
  ].filter(item => item.show);

  const getInitials = (name: string | null) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Sidebar className="w-64 border-r">
      <SidebarContent className="p-2">
        {profile && (
          <Card className="p-4 mb-4 bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20 animate-fade-in">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 ring-2 ring-primary/20 transition-transform hover:scale-105">
                <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground font-semibold">
                  {getInitials(profile.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate text-foreground">{profile.full_name || profile.email}</p>
                <p className="text-xs text-muted-foreground capitalize">{profile.role}</p>
              </div>
            </div>
          </Card>
        )}

        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider text-foreground">
            {t("account.settings")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {items.map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <NavLink
                      to={item.url}
                      end
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${
                          isActive
                            ? "bg-primary text-primary-foreground font-medium shadow-sm"
                            : "text-foreground"
                        }`
                      }
                    >
                      <item.icon className="h-5 w-5" />
                      <span className="font-medium">{item.title}</span>
                    </NavLink>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
