import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { AuthForm } from "@/components/auth/AuthForm";
import { Header } from "@/components/layout/Header";
import { ContestCard } from "@/components/contests/ContestCard";
import { ContestDetail } from "@/components/contests/ContestDetail";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { ClassManagement } from "@/components/admin/ClassManagement";
import { ContestManagement } from "@/components/contests/ContestManagement";
import { Contest } from "@/types/contest";
import { Profile } from "@/types/profile";
import { User, Session } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, Filter, Plus } from "lucide-react";
import { getContestWithCalculatedStatus } from "@/utils/contestStatus";
import { useLanguage } from "@/contexts/LanguageContext";

interface Category {
  id: string;
  name: string;
  color: string;
  text_color: string;
}

type ViewMode = "contests" | "detail" | "admin" | "contest-management";

const Index = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [contests, setContests] = useState<Contest[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedContest, setSelectedContest] = useState<Contest | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("contests");
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      fetchProfile();
    } else {
      setProfile(null);
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchContests();
    fetchCategories();
  }, []);

  // Auto-update contest statuses every minute
  useEffect(() => {
    const interval = setInterval(() => {
      // Recalculate status for all contests
      setContests(prevContests => 
        prevContests.map(getContestWithCalculatedStatus)
      );
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  const fetchProfile = async () => {
    if (!user) return;

    try {
      const { data: profileData, error: profileError } = await (supabase as any)
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      // Fetch user role from user_roles table
      const { data: roleData, error: roleError } = await (supabase as any)
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (roleError && roleError.code !== 'PGRST116') {
        console.error("Error fetching role:", roleError);
      }

      // Combine profile with actual role from user_roles
      const profile = {
        ...profileData,
        role: roleData?.role || profileData?.role || 'student'
      };

      setProfile(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchContests = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from("contests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      // Calculate real-time status for each contest
      const contestsWithStatus = (data || []).map(getContestWithCalculatedStatus);
      setContests(contestsWithStatus);
    } catch (error) {
      console.error("Error fetching contests:", error);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from("categories")
        .select("*")
        .order("name");

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const filteredContests = contests.filter((contest) => {
    const matchesSearch = contest.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         contest.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || contest.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">{t("common.loading")}</p>
        </div>
      </div>
    );
  }


  const handleContestClick = (contest: Contest) => {
    setSelectedContest(contest);
    setViewMode("detail");
  };

  const handleBackToContests = () => {
    setViewMode("contests");
    setSelectedContest(null);
  };

  const handleAdminClick = () => {
    setViewMode("admin");
  };

  const handleContestManagementClick = () => {
    setViewMode("contest-management");
    setSelectedContest(null);
  };

  const handleContestAdded = () => {
    fetchContests();
    setViewMode("contests");
    setSelectedContest(null);
  };

  const handleEditContest = (contest: Contest) => {
    // Switch to contest management mode for editing
    setViewMode("contest-management");
    setSelectedContest(contest);
  };

  const handleDeleteContest = (contestId: string) => {
    // Remove the contest from the list and refresh
    fetchContests();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <Header profile={profile} />

      <main className="container mx-auto px-4 py-8">
        {viewMode === "contests" && (
          <div className="space-y-6">
            <div className="text-center space-y-4 mb-8">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                {t("index.title")}
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                {t("index.subtitle")}
              </p>
            </div>

            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t("contest.search")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder={t("contest.allCategories")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("contest.allCategories")}</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.name}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {(profile?.role === 'admin' || profile?.role === 'teacher') && (
                  <Button 
                    onClick={() => navigate('/souteze/nova')} 
                    className="gap-2 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105"
                  >
                    <Plus className="h-4 w-4" />
                    {t("contestMgmt.addNew")}
                  </Button>
                )}
              </div>
            </div>

            {filteredContests.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  {searchTerm || selectedCategory !== "all" 
                    ? t("index.noContestsMatch")
                    : t("index.noContestsAvailable")
                  }
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredContests.map((contest) => (
                  <ContestCard
                    key={contest.id}
                    contest={contest}
                    categories={categories}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {viewMode === "detail" && selectedContest && (
          <ContestDetail
            contest={selectedContest}
            onBack={handleBackToContests}
            onEdit={handleEditContest}
            onDelete={handleDeleteContest}
          />
        )}

        {viewMode === "admin" && profile?.role === "admin" && (
          <AdminPanel onBack={handleBackToContests} />
        )}

        {viewMode === "contest-management" && (profile?.role === "admin" || profile?.role === "teacher") && (
          <ContestManagement
            onBack={handleBackToContests}
            onContestAdded={handleContestAdded}
            editContest={selectedContest}
          />
        )}
      </main>

      <footer className="border-t border-border/50 bg-card/30 backdrop-blur-sm mt-12">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center space-y-4">
            <h3 className="text-xl font-semibold text-foreground">{t("support.title")}</h3>
            <p className="text-muted-foreground">{t("support.description")}</p>
            {user && (
              <Button 
                onClick={() => navigate('/kontakt')}
                className="gap-2"
              >
                Kontaktovat nás
              </Button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
