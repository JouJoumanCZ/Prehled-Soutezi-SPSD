import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus, Edit2, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLanguage } from "@/contexts/LanguageContext";

interface Category {
  id: string;
  name: string;
  color: string;
  text_color: string;
}

export const CategoryManagement = () => {
  const { toast } = useToast();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryColor, setNewCategoryColor] = useState("#3b82f6");
  const [newCategoryTextColor, setNewCategoryTextColor] = useState("#ffffff");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);

  const { data: categories, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name");

      if (error) throw error;
      return data as Category[];
    },
  });

  const createCategory = useMutation({
    mutationFn: async (categoryData: { name: string; color: string; text_color: string }) => {
      const { data, error } = await supabase
        .from("categories")
        .insert([categoryData])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setNewCategoryName("");
      setNewCategoryColor("#3b82f6");
      setNewCategoryTextColor("#ffffff");
      toast({
        title: t("category.created"),
        description: t("category.createdDesc"),
      });
    },
    onError: (error) => {
      toast({
        title: t("common.error"),
        description: t("category.emptyError"),
        variant: "destructive",
      });
      console.error("Error creating category:", error);
    },
  });

  const updateCategory = useMutation({
    mutationFn: async (category: Category) => {
      const { data, error } = await supabase
        .from("categories")
        .update({
          name: category.name,
          color: category.color,
          text_color: category.text_color,
        })
        .eq("id", category.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setEditingCategory(null);
      toast({
        title: t("category.updated"),
        description: t("category.updatedDesc"),
      });
    },
    onError: (error) => {
      toast({
        title: t("common.error"),
        description: t("category.emptyError"),
        variant: "destructive",
      });
      console.error("Error updating category:", error);
    },
  });

  const deleteCategory = useMutation({
    mutationFn: async (categoryId: string) => {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", categoryId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setCategoryToDelete(null);
      toast({
        title: t("category.deleted"),
        description: t("category.deletedDesc"),
      });
    },
    onError: (error) => {
      toast({
        title: t("common.error"),
        description: t("category.deleteError"),
        variant: "destructive",
      });
      console.error("Error deleting category:", error);
    },
  });

  const handleCreateCategory = () => {
    if (!newCategoryName.trim()) {
      toast({
        title: t("common.error"),
        description: t("category.emptyError"),
        variant: "destructive",
      });
      return;
    }

    createCategory.mutate({
      name: newCategoryName.trim(),
      color: newCategoryColor,
      text_color: newCategoryTextColor,
    });
  };

  const handleUpdateCategory = () => {
    if (!editingCategory) return;

    if (!editingCategory.name.trim()) {
      toast({
        title: t("common.error"),
        description: t("category.emptyError"),
        variant: "destructive",
      });
      return;
    }

    updateCategory.mutate(editingCategory);
  };

  if (isLoading) {
    return <div>{t("common.loading")}</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("category.addNew")}</CardTitle>
          <CardDescription>
            {t("category.create")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="category-name">{t("category.name")}</Label>
              <Input
                id="category-name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder={t("category.name")}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category-color">{t("category.backgroundColor")}</Label>
              <div className="flex gap-2 items-center">
                <Input
                  id="category-color"
                  type="color"
                  value={newCategoryColor}
                  onChange={(e) => setNewCategoryColor(e.target.value)}
                  className="w-20 h-10"
                />
                <Input
                  value={newCategoryColor}
                  onChange={(e) => setNewCategoryColor(e.target.value)}
                  placeholder="#3b82f6"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category-text-color">{t("category.textColor")}</Label>
              <div className="flex gap-2 items-center">
                <Input
                  id="category-text-color"
                  type="color"
                  value={newCategoryTextColor}
                  onChange={(e) => setNewCategoryTextColor(e.target.value)}
                  className="w-20 h-10"
                />
                <Input
                  value={newCategoryTextColor}
                  onChange={(e) => setNewCategoryTextColor(e.target.value)}
                  placeholder="#ffffff"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <div 
                className="px-4 py-2 rounded-md flex-1 text-center font-medium"
                style={{ 
                  backgroundColor: newCategoryColor,
                  color: newCategoryTextColor
                }}
              >
                {t("category.preview")}
              </div>
            </div>
            <Button onClick={handleCreateCategory} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              {t("category.addNew")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("category.existing")}</CardTitle>
          <CardDescription>
            {t("category.manage")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {categories?.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("category.none")}</p>
            ) : (
              categories?.map((category) => (
                <div key={category.id}>
                  {editingCategory?.id === category.id ? (
                    <Card>
                      <CardContent className="pt-6">
                        <div className="grid gap-4">
                          <div className="grid gap-2">
                            <Label>{t("category.name")}</Label>
                            <Input
                              value={editingCategory.name}
                              onChange={(e) =>
                                setEditingCategory({
                                  ...editingCategory,
                                  name: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label>{t("category.backgroundColor")}</Label>
                            <div className="flex gap-2 items-center">
                              <Input
                                type="color"
                                value={editingCategory.color}
                                onChange={(e) =>
                                  setEditingCategory({
                                    ...editingCategory,
                                    color: e.target.value,
                                  })
                                }
                                className="w-20 h-10"
                              />
                              <Input
                                value={editingCategory.color}
                                onChange={(e) =>
                                  setEditingCategory({
                                    ...editingCategory,
                                    color: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="grid gap-2">
                            <Label>{t("category.textColor")}</Label>
                            <div className="flex gap-2 items-center">
                              <Input
                                type="color"
                                value={editingCategory.text_color}
                                onChange={(e) =>
                                  setEditingCategory({
                                    ...editingCategory,
                                    text_color: e.target.value,
                                  })
                                }
                                className="w-20 h-10"
                              />
                              <Input
                                value={editingCategory.text_color}
                                onChange={(e) =>
                                  setEditingCategory({
                                    ...editingCategory,
                                    text_color: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div 
                            className="px-4 py-2 rounded-md text-center font-medium"
                            style={{ 
                              backgroundColor: editingCategory.color,
                              color: editingCategory.text_color
                            }}
                          >
                            {t("category.preview")}
                          </div>
                          <div className="flex gap-2">
                            <Button onClick={handleUpdateCategory} className="flex-1">
                              {t("common.save")}
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => setEditingCategory(null)}
                              className="flex-1"
                            >
                              <X className="h-4 w-4 mr-2" />
                              {t("common.cancel")}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div
                          className="px-3 py-1 rounded-md font-medium"
                          style={{
                            backgroundColor: category.color,
                            color: category.text_color,
                          }}
                        >
                          {category.name}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingCategory(category)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setCategoryToDelete(category.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!categoryToDelete} onOpenChange={() => setCategoryToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("category.confirmDelete")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("category.deleteWarning")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => categoryToDelete && deleteCategory.mutate(categoryToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
