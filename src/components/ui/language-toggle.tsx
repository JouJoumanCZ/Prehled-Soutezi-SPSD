import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { Globe } from "lucide-react";

export const LanguageToggle = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setLanguage(language === "cs" ? "en" : "cs")}
      className="rounded-full"
    >
      <Globe className="h-5 w-5" />
      <span className="sr-only">Toggle language</span>
      <span className="ml-1 text-xs font-semibold">{language.toUpperCase()}</span>
    </Button>
  );
};
