import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/contexts/LanguageContext";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { User, Moon, Languages } from "lucide-react";

export const ProfileSettings = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          {t("profile.settings")}
        </h1>
        <p className="text-muted-foreground mt-2">
          {t("profile.settingsDesc")}
        </p>
      </div>

      <Card className="border-primary/20 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Moon className="h-5 w-5 text-primary" />
            {t("profile.appearance")}
          </CardTitle>
          <CardDescription>
            {t("profile.appearanceDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">{t("profile.theme")}</Label>
              <p className="text-sm text-muted-foreground">
                {t("profile.themeDesc")}
              </p>
            </div>
            <ThemeToggle />
          </div>
        </CardContent>
      </Card>

      <Card className="border-primary/20 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-primary" />
            {t("profile.language")}
          </CardTitle>
          <CardDescription>
            {t("profile.languageDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base">{t("profile.selectLanguage")}</Label>
              <p className="text-sm text-muted-foreground">
                {t("profile.selectLanguageDesc")}
              </p>
            </div>
            <LanguageToggle />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
