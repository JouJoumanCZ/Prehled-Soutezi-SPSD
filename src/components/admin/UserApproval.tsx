import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Check, X } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLanguage } from "@/contexts/LanguageContext";

interface PendingTeacher {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  approved: boolean;
  class_name: string | null;
}

export const UserApproval = () => {
  const [pendingTeachers, setPendingTeachers] = useState<PendingTeacher[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { t } = useLanguage();

  const fetchPendingTeachers = async () => {
    try {
      // First get the "učitel" class ID
      const { data: teacherClass } = await supabase
        .from("classes")
        .select("id")
        .eq("name", "učitel")
        .single();

      if (!teacherClass) {
        console.error("Teacher class not found");
        return;
      }

      // Then fetch unapproved users with that class
      const { data, error } = await supabase
        .from("profiles")
        .select("id, user_id, email, full_name, approved, class_id")
        .eq("approved", false)
        .eq("class_id", teacherClass.id);

      if (error) throw error;

      const teacherClassData = data?.map((user) => ({
        id: user.id,
        user_id: user.user_id,
        email: user.email,
        full_name: user.full_name,
        approved: user.approved,
        class_name: "učitel"
      })) || [];

      setPendingTeachers(teacherClassData);
    } catch (error) {
      console.error("Error fetching pending teachers:", error);
      toast({
        title: t("common.error"),
        description: t("approval.loadError"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingTeachers();
  }, []);

  const handleApprove = async (userId: string) => {
    try {
      // Update approval status
      const { error: approveError } = await supabase
        .from("profiles")
        .update({ approved: true })
        .eq("user_id", userId);

      if (approveError) throw approveError;

      // Assign teacher role
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role: "teacher" });

      if (roleError) throw roleError;

      toast({
        title: t("approval.approved"),
        description: t("approval.approvedDesc"),
      });

      fetchPendingTeachers();
    } catch (error) {
      console.error("Error approving teacher:", error);
      toast({
        title: t("common.error"),
        description: t("approval.approveError"),
        variant: "destructive",
      });
    }
  };

  const handleReject = async (userId: string) => {
    try {
      // Call edge function to delete user from auth
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("No session found");
      }

      const response = await fetch(
        `https://mpxejundhtjrwqsjhpat.supabase.co/functions/v1/delete-user`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ userId }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete user');
      }

      toast({
        title: t("approval.rejected"),
        description: t("approval.rejectedDesc"),
      });

      fetchPendingTeachers();
    } catch (error) {
      console.error("Error rejecting teacher:", error);
      toast({
        title: t("common.error"),
        description: t("approval.rejectError"),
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
        <CardTitle>{t("approval.title")}</CardTitle>
        <CardDescription>
          {t("approval.description")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {pendingTeachers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("approval.noPending")}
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
              {pendingTeachers.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell>{teacher.full_name || t("teacher.notSpecified")}</TableCell>
                  <TableCell>{teacher.email}</TableCell>
                  <TableCell>{teacher.class_name}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleApprove(teacher.user_id)}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      {t("approval.approve")}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleReject(teacher.user_id)}
                    >
                      <X className="h-4 w-4 mr-1" />
                      {t("approval.reject")}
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
