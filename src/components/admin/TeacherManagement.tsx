import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { UserMinus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLanguage } from "@/contexts/LanguageContext";

interface Teacher {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  class_name: string | null;
}

export const TeacherManagement = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { t } = useLanguage();

  const fetchTeachers = async () => {
    try {
      // Get all users who have teacher role
      const { data: teacherRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "teacher");

      if (rolesError) throw rolesError;

      if (!teacherRoles || teacherRoles.length === 0) {
        setTeachers([]);
        setLoading(false);
        return;
      }

      const teacherUserIds = teacherRoles.map(r => r.user_id);

      // Get profiles for these users
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select(`
          id,
          user_id,
          email,
          full_name,
          class_id,
          classes (
            name
          )
        `)
        .in("user_id", teacherUserIds);

      if (profilesError) throw profilesError;

      const teachersData = profiles?.map((profile: any) => ({
        id: profile.id,
        user_id: profile.user_id,
        email: profile.email,
        full_name: profile.full_name,
        class_name: profile.classes?.name || null,
      })) || [];

      setTeachers(teachersData);
    } catch (error) {
      console.error("Error fetching teachers:", error);
      toast({
        title: t("common.error"),
        description: t("teacher.loadError"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const handleRemoveTeacherRole = async (userId: string, userName: string) => {
    if (!confirm(`${t("teacher.confirmRemove")} ${userName}? ${t("teacher.confirmRemoveDesc")}`)) {
      return;
    }

    try {
      // Remove teacher role
      const { error: deleteError } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .eq("role", "teacher");

      if (deleteError) throw deleteError;

      // Add student role
      const { error: insertError } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role: "student" });

      if (insertError) throw insertError;

      toast({
        title: t("common.success"),
        description: t("teacher.roleRemoved"),
      });

      fetchTeachers();
    } catch (error) {
      console.error("Error removing teacher role:", error);
      toast({
        title: t("common.error"),
        description: t("teacher.removeError"),
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <div>{t("common.loading")}</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("teacher.management")}</CardTitle>
        <CardDescription>
          {t("teacher.manageDesc")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {teachers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("teacher.none")}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("teacher.name")}</TableHead>
                <TableHead>{t("teacher.email")}</TableHead>
                <TableHead>{t("teacher.class")}</TableHead>
                <TableHead className="text-right">{t("teacher.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teachers.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell>{teacher.full_name || t("teacher.notSpecified")}</TableCell>
                  <TableCell>{teacher.email}</TableCell>
                  <TableCell>{teacher.class_name || t("teacher.notSpecified")}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleRemoveTeacherRole(teacher.user_id, teacher.full_name || teacher.email)}
                    >
                      <UserMinus className="h-4 w-4 mr-1" />
                      {t("teacher.removeRole")}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
