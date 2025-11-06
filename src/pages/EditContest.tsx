import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Contest } from "@/types/contest";
import { ContestManagement } from "@/components/contests/ContestManagement";

export const EditContest = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [contest, setContest] = useState<Contest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContest = async () => {
      if (!id) {
        navigate("/");
        return;
      }

      const { data, error } = await supabase
        .from("contests")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        console.error("Error fetching contest:", error);
        navigate("/");
        return;
      }

      setContest(data as Contest);
      setLoading(false);
    };

    fetchContest();
  }, [id, navigate]);

  const handleBack = () => {
    navigate(`/souteze/${id}`);
  };

  const handleContestUpdated = () => {
    navigate(`/souteze/${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-8">
        <ContestManagement
          onBack={handleBack}
          onContestAdded={handleContestUpdated}
          editContest={contest}
        />
      </div>
    </div>
  );
};
