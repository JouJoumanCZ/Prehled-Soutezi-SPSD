import { useState, useEffect } from "react";
import { Contest } from "@/types/contest";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, ArrowLeft, Edit, Upload, X } from "lucide-react";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/LanguageContext";

interface ContestManagementProps {
  onBack: () => void;
  onContestAdded: () => void;
  editContest?: Contest | null;
}

export const ContestManagement = ({ onBack, onContestAdded, editContest }: ContestManagementProps) => {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    start_date: "",
    end_date: "",
    registration_deadline: "",
    max_participants: "",
    rules: "",
    prizes: "",
    image_url: "",
    status: "upcoming" as "upcoming" | "active" | "finished" | "cancelled",
  });
  const [attachments, setAttachments] = useState<Array<{ name: string; url: string }>>([]);

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (editContest) {
      // Convert UTC dates to Prague timezone for display
      const formatDateForInput = (dateString: string | null) => {
        if (!dateString) return "";
        const utcDate = new Date(dateString);
        const pragueDate = toZonedTime(utcDate, "Europe/Prague");
        return format(pragueDate, "yyyy-MM-dd'T'HH:mm");
      };

      setFormData({
        title: editContest.title || "",
        description: editContest.description || "",
        category: editContest.category || "",
        start_date: formatDateForInput(editContest.start_date),
        end_date: formatDateForInput(editContest.end_date),
        registration_deadline: formatDateForInput(editContest.registration_deadline),
        max_participants: editContest.max_participants?.toString() || "",
        rules: editContest.rules || "",
        prizes: editContest.prizes || "",
        image_url: editContest.image_url || "",
        status: editContest.status || "upcoming",
      });
      
      // Load existing attachments
      if (editContest.attachments && Array.isArray(editContest.attachments)) {
        setAttachments(editContest.attachments as Array<{ name: string; url: string }>);
      }
    }
  }, [editContest]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const uploadedFiles: Array<{ name: string; url: string }> = [];

      for (const file of Array.from(files)) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('contest-files')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('contest-files')
          .getPublicUrl(filePath);

        uploadedFiles.push({ name: file.name, url: publicUrl });
      }

      setAttachments([...attachments, ...uploadedFiles]);
      toast({
        title: t("contestMgmt.filesUploaded"),
        description: t("contestMgmt.filesUploadedDesc").replace("{count}", uploadedFiles.length.toString()),
      });
    } catch (error: any) {
      toast({
        title: t("contestMgmt.uploadError"),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = async (index: number) => {
    const attachment = attachments[index];
    try {
      // Extract file path from URL
      const urlParts = attachment.url.split('/');
      const filePath = urlParts[urlParts.length - 1];
      
      await supabase.storage
        .from('contest-files')
        .remove([filePath]);

      const updatedAttachments = attachments.filter((_, i) => i !== index);
      setAttachments(updatedAttachments);

      // If editing existing contest, update database immediately
      if (editContest) {
        const { error } = await supabase
          .from('contests')
          .update({ attachments: updatedAttachments })
          .eq('id', editContest.id);

        if (error) throw error;
      }

      toast({
        title: t("contestMgmt.fileRemoved"),
        description: t("contestMgmt.fileRemovedDesc"),
      });
    } catch (error: any) {
      toast({
        title: t("contestMgmt.removeError"),
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        throw new Error(t("contestMgmt.notLoggedIn"));
      }

      // Check if user is approved
      const { data: profile } = await supabase
        .from('profiles')
        .select('approved')
        .eq('user_id', userData.user.id)
        .single();

      if (profile && !profile.approved) {
        throw new Error("Váš účet ještě nebyl potvrzen administrátorem. Prosím počkejte na schválení.");
      }

      // Convert Prague timezone dates to UTC for storage
      const convertToUTC = (dateString: string | null) => {
        if (!dateString) return null;
        const pragueDate = new Date(dateString);
        const utcDate = fromZonedTime(pragueDate, "Europe/Prague");
        return utcDate.toISOString();
      };

      const contestData = {
        ...formData,
        max_participants: formData.max_participants ? parseInt(formData.max_participants) : null,
        start_date: convertToUTC(formData.start_date),
        end_date: convertToUTC(formData.end_date),
        registration_deadline: convertToUTC(formData.registration_deadline),
        organizer_id: userData.user.id,
        attachments: attachments,
      };

      if (editContest) {
        const { error } = await supabase
          .from("contests")
          .update(contestData)
          .eq('id', editContest.id);

        if (error) throw error;

        toast({
          title: t("contestMgmt.updated"),
          description: t("contestMgmt.updatedDesc"),
        });
      } else {
        const { error } = await supabase
          .from("contests")
          .insert([contestData]);

        if (error) throw error;

        toast({
          title: t("contestMgmt.added"),
          description: t("contestMgmt.addedDesc"),
        });
      }

      setFormData({
        title: "",
        description: "",
        category: "",
        start_date: "",
        end_date: "",
        registration_deadline: "",
        max_participants: "",
        rules: "",
        prizes: "",
        image_url: "",
        status: "upcoming" as "upcoming" | "active" | "finished" | "cancelled",
      });
      setAttachments([]);

      onContestAdded();
    } catch (error: any) {
      // Check if it's an RLS policy violation and provide a user-friendly message
      const errorMessage = error.message?.includes('row-level security policy') || error.message?.includes('violates')
        ? "Váš účet ještě nebyl potvrzen administrátorem. Prosím počkejte na schválení."
        : error.message;
      
      toast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={onBack} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-2" />
        {t("common.backToOverview")}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {editContest ? <Edit className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            {editContest ? t("contestMgmt.edit") : t("contestMgmt.addNew")}
          </CardTitle>
          <CardDescription>
            {editContest ? t("contestMgmt.editDesc") : t("contestMgmt.addDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">{t("contest.title")} *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  placeholder={t("contestMgmt.namePlaceholder")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">{t("contest.category")} *</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                  disabled={categoriesLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={categoriesLoading ? t("common.loading") : t("contestMgmt.categoryPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.name}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t("contest.description")}</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder={t("contestMgmt.descPlaceholder")}
                rows={3}
              />
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_date">{t("contest.startDate")}</Label>
                <Input
                  id="start_date"
                  type="datetime-local"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end_date">{t("contest.endDate")}</Label>
                <Input
                  id="end_date"
                  type="datetime-local"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="registration_deadline">{t("contest.registrationDeadline")}</Label>
                <Input
                  id="registration_deadline"
                  type="datetime-local"
                  value={formData.registration_deadline}
                  onChange={(e) => setFormData({ ...formData, registration_deadline: e.target.value })}
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="max_participants">{t("contest.maxParticipants")}</Label>
                <Input
                  id="max_participants"
                  type="number"
                  min="1"
                  value={formData.max_participants}
                  onChange={(e) => setFormData({ ...formData, max_participants: e.target.value })}
                  placeholder={t("contestMgmt.maxParticipantsPlaceholder")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="image_url">{t("contest.imageUrl")}</Label>
                <Input
                  id="image_url"
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder={t("contestMgmt.imageUrlPlaceholder")}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prizes">{t("contest.prizes")}</Label>
              <Input
                id="prizes"
                value={formData.prizes}
                onChange={(e) => setFormData({ ...formData, prizes: e.target.value })}
                placeholder={t("contestMgmt.prizeExample")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rules">{t("contest.rules")}</Label>
              <Textarea
                id="rules"
                value={formData.rules}
                onChange={(e) => setFormData({ ...formData, rules: e.target.value })}
                placeholder={t("contestMgmt.rulesPlaceholder")}
                rows={5}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="attachments">{t("contest.attachments")}</Label>
              <p className="text-sm text-muted-foreground">{t("contest.fileLimit")}</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Input
                    id="attachments"
                    type="file"
                    multiple
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="flex-1"
                  />
                  {uploading && <span className="text-sm text-muted-foreground">{t("contestMgmt.uploading")}</span>}
                </div>
                {attachments.length > 0 && (
                  <div className="space-y-2 mt-2">
                    {attachments.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-muted rounded-md">
                        <span className="text-sm truncate flex-1">{file.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAttachment(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading || uploading}>
              {loading 
                ? (editContest ? t("contestMgmt.saving") : t("contestMgmt.adding")) 
                : (editContest ? t("contestMgmt.saveChanges") : t("contestMgmt.addContest"))
              }
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};