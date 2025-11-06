import { useNavigate, useLocation } from "react-router-dom";
import { ContestManagement } from "@/components/contests/ContestManagement";
import { Contest } from "@/types/contest";

export const CreateContest = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const editContest = location.state?.contest as Contest | null;

  const handleBack = () => {
    navigate("/");
  };

  const handleContestAdded = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-8">
        <ContestManagement
          onBack={handleBack}
          onContestAdded={handleContestAdded}
          editContest={editContest}
        />
      </div>
    </div>
  );
};
