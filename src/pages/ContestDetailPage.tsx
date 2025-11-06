import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Contest } from "@/types/contest";
import { Profile } from "@/types/profile";
import { ContestDetail } from "@/components/contests/ContestDetail";
import { useLanguage } from "@/contexts/LanguageContext";
import { Header } from "@/components/layout/Header";

export const ContestDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [contest, setContest] = useState<Contest | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      // Fetch contest
      const { data: contestData, error: contestError } = await supabase
        .from("contests")
        .select("*")
        .eq("id", id)
        .single();

      if (contestError || !contestData) {
        console.error("Error fetching contest:", contestError);
        navigate("/");
        return;
      }

      // Fetch user profile if logged in
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*, classes(name)")
          .eq("user_id", session.user.id)
          .single();

        const { data: roleData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (profileData) {
          const merged = { ...(profileData as any), role: roleData?.role || (profileData as any).role || 'student' };
          setProfile(merged as Profile);
        }
      }

      setContest(contestData as Contest);
      setLoading(false);
    };

    fetchData();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header profile={profile} />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/4"></div>
            <div className="h-64 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!contest) {
    return null;
  }

  const handleEdit = (contest: Contest) => {
    navigate(`/souteze/${contest.id}/upravit`);
  };

  const handleDelete = (contestId: string) => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      <Header profile={profile} />
      <div className="container mx-auto px-4 py-8">
        <ContestDetail 
          contest={contest} 
          onBack={() => navigate("/")}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </div>
    </div>
  );
};
