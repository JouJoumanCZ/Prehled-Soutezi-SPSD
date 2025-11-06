import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/contexts/LanguageContext";
import { UserApproval } from "./UserApproval";
import { ClassManagement } from "./ClassManagement";
import { TeacherManagement } from "./TeacherManagement";
import { CategoryManagement } from "./CategoryManagement";
import { SupportRequestsManagement } from "./SupportRequestsManagement";
import { BlockedEmailsManagement } from "./BlockedEmailsManagement";
import { BrevoStats } from "./BrevoStats";

interface AdminPanelProps {
  onBack?: () => void;
}

export const AdminPanel = ({ onBack }: AdminPanelProps) => {
  const { t } = useLanguage();
  
  return (
    <div className="space-y-6 max-w-4xl">
      <Card className="border-primary/20 shadow-md">
        <CardHeader>
          <CardTitle>{t("admin.title")}</CardTitle>
          <CardDescription>
            {t("admin.description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="approvals" className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              <TabsTrigger value="approvals">{t("admin.approvals")}</TabsTrigger>
              <TabsTrigger value="categories">{t("admin.categories")}</TabsTrigger>
              <TabsTrigger value="classes">{t("admin.classes")}</TabsTrigger>
              <TabsTrigger value="teachers">{t("admin.teachers")}</TabsTrigger>
              <TabsTrigger value="support">Podpora</TabsTrigger>
              <TabsTrigger value="blocked">Blokované emaily</TabsTrigger>
              <TabsTrigger value="brevo">Email Statistiky</TabsTrigger>
            </TabsList>
            <TabsContent value="approvals" className="mt-6">
              <UserApproval />
            </TabsContent>
            <TabsContent value="categories" className="mt-6">
              <CategoryManagement />
            </TabsContent>
            <TabsContent value="classes" className="mt-6">
              <ClassManagement />
            </TabsContent>
            <TabsContent value="teachers" className="mt-6">
              <TeacherManagement />
            </TabsContent>
            <TabsContent value="support" className="mt-6">
              <SupportRequestsManagement />
            </TabsContent>
            <TabsContent value="blocked" className="mt-6">
              <BlockedEmailsManagement />
            </TabsContent>
            <TabsContent value="brevo" className="mt-6">
              <BrevoStats />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};