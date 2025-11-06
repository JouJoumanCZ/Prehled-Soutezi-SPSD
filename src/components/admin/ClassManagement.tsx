import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Trash2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export const ClassManagement = () => {
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [newClassName, setNewClassName] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    const { data, error } = await supabase
      .from('classes')
      .select('id, name')
      .order('name');

    if (error) {
      toast({
        title: t("common.error"),
        description: t("class.loadError"),
        variant: "destructive",
      });
      return;
    }

    if (data) setClasses(data);
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;

    setLoading(true);
    const { error } = await supabase
      .from('classes')
      .insert({ name: newClassName.trim() });

    if (error) {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: t("common.success"),
        description: t("class.added"),
      });
      setNewClassName("");
      fetchClasses();
    }
    setLoading(false);
  };

  const handleDeleteClass = async (id: string) => {
    if (!confirm(t("class.confirmDelete"))) return;

    const { error } = await supabase
      .from('classes')
      .delete()
      .eq('id', id);

    if (error) {
      toast({
        title: t("common.error"),
        description: t("class.deleteError"),
        variant: "destructive",
      });
    } else {
      toast({
        title: t("common.success"),
        description: t("class.deleted"),
      });
      fetchClasses();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("class.management")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleAddClass} className="flex gap-2">
          <Input
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
            placeholder={t("class.namePlaceholder")}
            required
          />
          <Button type="submit" disabled={loading}>
            {t("common.add")}
          </Button>
        </form>

        <div className="space-y-2">
          {classes.map((cls) => (
            <div key={cls.id} className="flex items-center justify-between p-2 border rounded">
              <span>{cls.name}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleDeleteClass(cls.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};