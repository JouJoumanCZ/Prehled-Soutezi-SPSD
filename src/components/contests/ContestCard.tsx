import { Contest } from "@/types/contest";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, Trophy, Paperclip } from "lucide-react";
import { formatInTimeZone } from "date-fns-tz";
import { cs, enUS } from "date-fns/locale";
import { getContestWithCalculatedStatus } from "@/utils/contestStatus";
import { useLanguage } from "@/contexts/LanguageContext";
import { useNavigate } from "react-router-dom";

interface Category {
  id: string;
  name: string;
  color: string;
  text_color: string;
}

interface ContestCardProps {
  contest: Contest;
  categories: Category[];
  onClick?: () => void;
}

export const ContestCard = ({ contest: originalContest, categories, onClick }: ContestCardProps) => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const locale = language === "cs" ? cs : enUS;
  
  // Calculate real-time status
  const contest = getContestWithCalculatedStatus(originalContest);
  const getStatusColor = (status: string) => {
    switch (status) {
      case "upcoming": return "secondary";
      case "active": return "default";
      case "finished": return "outline";
      case "cancelled": return "destructive";
      default: return "outline";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "upcoming": return t("contest.upcoming");
      case "active": return t("contest.active");
      case "finished": return t("contest.finished");
      case "cancelled": return t("contest.cancelled");
      default: return status;
    }
  };

  const getCategoryData = (categoryName: string) => {
    const category = categories.find(cat => 
      cat.name.toLowerCase() === categoryName.toLowerCase()
    );
    return category || { color: "hsl(220, 70%, 50%)", text_color: "white" };
  };

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      navigate(`/souteze/${contest.id}`);
    }
  };

  return (
    <Card 
      className="cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-105 bg-card/80 backdrop-blur-sm border-border/50"
      onClick={handleClick}
    >
      {contest.image_url && contest.image_url.startsWith('http') ? (
        <div className="h-48 overflow-hidden rounded-t-lg">
          <img
            src={contest.image_url}
            alt={contest.title}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      ) : (
        <div 
          className="h-48 rounded-t-lg flex items-center justify-center"
          style={{ 
            backgroundColor: getCategoryData(contest.category).color,
            color: getCategoryData(contest.category).text_color 
          }}
        >
          <span className="text-xl font-semibold">{contest.category}</span>
        </div>
      )}
      
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start gap-2">
          <CardTitle className="text-lg font-semibold line-clamp-2">
            {contest.title}
          </CardTitle>
          <Badge variant={getStatusColor(contest.status)} className="shrink-0">
            {getStatusText(contest.status)}
          </Badge>
        </div>
        <CardDescription className="line-clamp-2">
          {contest.description}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          {contest.start_date && (
            <span>
              {formatInTimeZone(new Date(contest.start_date), "Europe/Prague", "d. MMMM yyyy", { locale })}
            </span>
          )}
        </div>
        
        {contest.max_participants && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" />
            <span>
              {contest.current_participants || 0} / {contest.max_participants} {t("contest.currentParticipants")}
            </span>
          </div>
        )}
        
        {contest.prizes && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Trophy className="h-4 w-4" />
            <span className="line-clamp-1">{contest.prizes}</span>
          </div>
        )}
        
        {contest.attachments && Array.isArray(contest.attachments) && contest.attachments.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Paperclip className="h-4 w-4" />
            <span>{contest.attachments.length} {t("contest.attachments").toLowerCase()}</span>
          </div>
        )}
        
        <Badge 
          variant="outline" 
          className="text-xs border-0"
          style={{ 
            backgroundColor: getCategoryData(contest.category).color,
            color: getCategoryData(contest.category).text_color 
          }}
        >
          {contest.category}
        </Badge>
      </CardContent>
    </Card>
  );
};