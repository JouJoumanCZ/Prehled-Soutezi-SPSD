import { useState, useEffect } from "react";
import { Contest } from "@/types/contest";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Users, Trophy, Clock, User, Edit, Trash2, Paperclip, Download, FileImage } from "lucide-react";
import { formatInTimeZone } from "date-fns-tz";
import { cs, enUS } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { getContestWithCalculatedStatus } from "@/utils/contestStatus";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ContestDetailProps {
  contest: Contest;
  onBack: () => void;
  onEdit?: (contest: Contest) => void;
  onDelete?: (contestId: string) => void;
}

export const ContestDetail = ({ contest: originalContest, onBack, onEdit, onDelete }: ContestDetailProps) => {
  const { t, language } = useLanguage();
  const locale = language === "cs" ? cs : enUS;
  
  // State for real-time status updates
  const [contest, setContest] = useState(() => getContestWithCalculatedStatus(originalContest));
  const [isRegistered, setIsRegistered] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);
  const [userApproved, setUserApproved] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<Array<{id: string, full_name: string, email: string, class_name?: string}>>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [organizerInfo, setOrganizerInfo] = useState<{full_name: string} | null>(null);
  const { toast } = useToast();

  // Auto-update contest status every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setContest(getContestWithCalculatedStatus(originalContest));
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [originalContest]);

  // Update contest when originalContest changes
  useEffect(() => {
    setContest(getContestWithCalculatedStatus(originalContest));
  }, [originalContest]);

  useEffect(() => {
    const checkUserStatusAndLoadData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        
        // Check if user is admin or teacher
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        const userIsAdmin = roleData?.role === 'admin';
        const userIsTeacher = roleData?.role === 'teacher';
        setIsAdmin(userIsAdmin);
        setIsTeacher(userIsTeacher);
        
        // Check if user is approved
        const { data: profileData } = await supabase
          .from('profiles')
          .select('approved')
          .eq('user_id', user.id)
          .single();
        
        setUserApproved(profileData?.approved || false);
        
        // Check registration status
        const { data } = await supabase
          .from('registrations')
          .select('id')
          .eq('contest_id', contest.id)
          .eq('user_id', user.id)
          .single();
        
        setIsRegistered(!!data);

        // If admin or teacher, load registered users
        if (userIsAdmin || userIsTeacher) {
          setLoadingUsers(true);
          const { data: registrations } = await supabase
            .from('registrations')
            .select('user_id')
            .eq('contest_id', contest.id);

          if (registrations && registrations.length > 0) {
            const userIds = registrations.map(reg => reg.user_id);
            const { data: profiles } = await supabase
              .from('profiles')
              .select('user_id, full_name, email, class_id, classes(name)')
              .in('user_id', userIds);

            if (profiles) {
              const formattedUsers = profiles.map((profile: any) => ({
                id: profile.user_id,
                full_name: profile.full_name || 'Neznámý uživatel',
                email: profile.email,
                class_name: profile.classes?.name || 'Bez třídy'
              }));
              setRegisteredUsers(formattedUsers);
            }
          }
          setLoadingUsers(false);
        }
      }
      
      // Load organizer info
      const { data: organizerProfile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', contest.organizer_id)
        .maybeSingle();
      
      if (organizerProfile) {
        setOrganizerInfo(organizerProfile);
      }
    };

    checkUserStatusAndLoadData();
  }, [contest.id, contest.organizer_id]);

  const handleRegistration = async () => {
    if (!userId) {
      toast({
        title: "Chyba",
        description: "Musíte být přihlášeni pro registraci do soutěže.",
        variant: "destructive",
      });
      return;
    }

    // Check if user is approved
    if (!isRegistered && !userApproved) {
      toast({
        title: "Účet neschválen",
        description: "Váš účet ještě nebyl schválen administrátorem. Pro registraci do soutěže musíte počkat na schválení.",
        variant: "destructive",
      });
      return;
    }

    // Check if registration deadline has passed
    if (!isRegistered && contest.registration_deadline) {
      const now = new Date();
      const deadline = new Date(contest.registration_deadline);
      if (now > deadline) {
        toast({
          title: "Registrace ukončena",
          description: "Lhůta pro registraci do této soutěže již uplynula.",
          variant: "destructive",
        });
        return;
      }
    }

    // Check if contest is full before allowing registration
    if (!isRegistered && contest.max_participants && contest.current_participants >= contest.max_participants) {
      toast({
        title: "Soutěž je plná",
        description: "Do této soutěže se již nelze přihlásit, dosažen maximální počet účastníků.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      if (isRegistered) {
        // Odregistrovat
        const { error } = await supabase
          .from('registrations')
          .delete()
          .eq('contest_id', contest.id)
          .eq('user_id', userId);

        if (error) throw error;

        setIsRegistered(false);
        toast({
          title: "Úspěch",
          description: "Byli jste úspěšně odregistrováni ze soutěže.",
        });
        
        // If admin or teacher, refresh the user list
        if (isAdmin || isTeacher) {
          setLoadingUsers(true);
          const { data: registrations } = await supabase
            .from('registrations')
            .select('user_id')
            .eq('contest_id', contest.id);

          if (registrations && registrations.length > 0) {
            const userIds = registrations.map(reg => reg.user_id);
            const { data: profiles } = await supabase
              .from('profiles')
              .select('user_id, full_name, email, class_id, classes(name)')
              .in('user_id', userIds);

            if (profiles) {
              const formattedUsers = profiles.map(profile => ({
                id: profile.user_id,
                full_name: profile.full_name || 'Neznámý uživatel',
                email: profile.email
              }));
              setRegisteredUsers(formattedUsers);
            }
          } else {
            setRegisteredUsers([]);
          }
          setLoadingUsers(false);
        }
      } else {
        // Registrovat
        const { error } = await supabase
          .from('registrations')
          .insert([{
            contest_id: contest.id,
            user_id: userId
          }]);

        if (error) {
          if (error.code === '23505') { // Unique constraint violation
            toast({
              title: "Informace",
              description: "Již jste registrováni v této soutěži.",
              variant: "default",
            });
            setIsRegistered(true);
          } else {
            throw error;
          }
        } else {
          setIsRegistered(true);
          toast({
            title: "Úspěch",
            description: "Byli jste úspěšně zaregistrováni do soutěže.",
          });
          
          // If admin or teacher, refresh the user list
          if (isAdmin || isTeacher) {
            setLoadingUsers(true);
            const { data: registrations } = await supabase
              .from('registrations')
              .select('user_id')
              .eq('contest_id', contest.id);

            if (registrations && registrations.length > 0) {
              const userIds = registrations.map(reg => reg.user_id);
            const { data: profiles } = await supabase
              .from('profiles')
              .select('user_id, full_name, email, class_id, classes(name)')
              .in('user_id', userIds);

              if (profiles) {
                const formattedUsers = profiles.map(profile => ({
                  id: profile.user_id,
                  full_name: profile.full_name || 'Neznámý uživatel',
                  email: profile.email
                }));
                setRegisteredUsers(formattedUsers);
              }
            } else {
              setRegisteredUsers([]);
            }
            setLoadingUsers(false);
          }
        }
      }
    } catch (error) {
      console.error('Registration error:', error);
      toast({
        title: "Chyba",
        description: "Nastala chyba při registraci. Zkuste to prosím znovu.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      const { error } = await supabase
        .from('contests')
        .delete()
        .eq('id', contest.id);

      if (error) throw error;

      toast({
        title: "Úspěch",
        description: "Soutěž byla úspěšně odstraněna.",
      });

      onDelete?.(contest.id);
      onBack();
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: "Chyba",
        description: "Nastala chyba při odstraňování soutěže. Zkuste to prosím znovu.",
        variant: "destructive",
      });
    }
  };

  const getCategoryColor = (category: string) => {
    const normalizedCategory = category.toLowerCase().replace(/\s+/g, '');
    switch (normalizedCategory) {
      case "debata": return "bg-category-debata";
      case "matematika": return "bg-category-matematika";
      case "chemie": return "bg-category-chemie";
      case "informatika": return "bg-category-informatika";
      case "fyzika": return "bg-category-fyzika";
      case "biologie": return "bg-category-biologie";
      case "historie": return "bg-category-historie";
      case "literatura": return "bg-category-literatura";
      default: return "bg-primary";
    }
  };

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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t("contest.back")}
        </Button>
        
        {(isAdmin || (isTeacher && contest.organizer_id === userId)) && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onEdit?.(contest)}>
              <Edit className="h-4 w-4 mr-2" />
              {t("contest.edit")}
            </Button>
            
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  {t("contest.delete")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Opravdu chcete smazat tuto soutěž?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tato akce je nevratná. Soutěž "{contest.title}" bude trvale odstraněna včetně všech přihlášek.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Zrušit</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Smazat soutěž
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {contest.image_url && contest.image_url.startsWith('http') ? (
        <div className="w-full h-64 overflow-hidden rounded-lg">
          <img
            src={contest.image_url}
            alt={contest.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      ) : (
        <div className={`w-full h-64 rounded-lg ${getCategoryColor(contest.category)} flex items-center justify-center`}>
          <span className="text-white text-3xl font-bold">{contest.category}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex justify-between items-start gap-4">
            <div>
              <CardTitle className="text-2xl font-bold mb-2">
                {contest.title}
              </CardTitle>
              <CardDescription className="text-base">
                {contest.description}
              </CardDescription>
              {organizerInfo && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Organizátor: <span className="font-medium">{organizerInfo.full_name}</span>
                </p>
              )}
            </div>
            <Badge variant={getStatusColor(contest.status)} className="text-sm px-3 py-1">
              {getStatusText(contest.status)}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-4">
              {contest.start_date && (
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">{t("contest.startDate")}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatInTimeZone(new Date(contest.start_date), "Europe/Prague", "d. MMMM yyyy, HH:mm", { locale })}
                    </p>
                  </div>
                </div>
              )}

              {contest.end_date && (
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">{t("contest.endDate")}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatInTimeZone(new Date(contest.end_date), "Europe/Prague", "d. MMMM yyyy, HH:mm", { locale })}
                    </p>
                  </div>
                </div>
              )}

              {contest.registration_deadline && (
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">{t("contest.registrationDeadline")}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatInTimeZone(new Date(contest.registration_deadline), "Europe/Prague", "d. MMMM yyyy, HH:mm", { locale })}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {contest.max_participants && (
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">{t("contest.participants")}</p>
                    <p className="text-sm text-muted-foreground">
                      {contest.current_participants || 0} / {contest.max_participants}
                    </p>
                  </div>
                </div>
              )}

              {contest.prizes && (
                <div className="flex items-center gap-3">
                  <Trophy className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">{t("contest.prizes")}</p>
                    <p className="text-sm text-muted-foreground">
                      {contest.prizes}
                    </p>
                  </div>
                </div>
              )}

              <div>
                <p className="font-medium mb-1">{t("contest.category")}</p>
                <Badge variant="outline">{contest.category}</Badge>
              </div>
            </div>
          </div>

          {contest.rules && (
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">{t("contest.rules")}</h3>
              <div className="prose prose-sm max-w-none">
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {contest.rules}
                </p>
              </div>
            </div>
          )}

          {contest.attachments && Array.isArray(contest.attachments) && contest.attachments.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Paperclip className="h-5 w-5" />
                {t("contest.attachments")}
              </h3>
              <div className="grid md:grid-cols-2 gap-3">
                {contest.attachments.map((file: { name: string; url: string }, index: number) => {
                  const isImage = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(file.name);
                  
                  return (
                    <div key={index} className="space-y-2">
                      {isImage ? (
                        <div className="rounded-lg overflow-hidden border border-border">
                          <img
                            src={file.url}
                            alt={file.name}
                            className="w-full h-48 object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                          <div className="p-3 bg-muted/50">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <FileImage className="h-4 w-4 shrink-0 text-primary" />
                                <span className="text-sm truncate">{file.name}</span>
                              </div>
                              <a
                                href={file.url}
                                download={file.name}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Download className="h-4 w-4 text-primary hover:text-primary/80" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between p-3 bg-muted rounded-lg border border-border">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Paperclip className="h-4 w-4 shrink-0 text-primary" />
                            <span className="text-sm truncate">{file.name}</span>
                          </div>
                          <a
                            href={file.url}
                            download={file.name}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Download className="h-4 w-4 text-primary hover:text-primary/80" />
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {contest.status === "upcoming" && userId && (
            <Button 
              className="w-full md:w-auto" 
              onClick={handleRegistration}
              disabled={isLoading || 
                (!isRegistered && !userApproved) ||
                (!isRegistered && contest.max_participants && contest.current_participants >= contest.max_participants) ||
                (!isRegistered && contest.registration_deadline && new Date() > new Date(contest.registration_deadline))
              }
            >
              {isLoading 
                ? "Zpracovává se..." 
                : !isRegistered && !userApproved
                  ? "Účet neschválen"
                  : !isRegistered && contest.max_participants && contest.current_participants >= contest.max_participants
                    ? "Soutěž je plná"
                    : !isRegistered && contest.registration_deadline && new Date() > new Date(contest.registration_deadline)
                      ? "Registrace ukončena"
                      : isRegistered 
                        ? "Odregistrovat se" 
                        : "Přihlásit se do soutěže"
              }
            </Button>
          )}

          {(isAdmin || isTeacher) && (
            <div className="mt-8 pt-6 border-t">
              <h3 className="text-lg font-semibold mb-4">Přihlášení účastníci</h3>
              {loadingUsers ? (
                <p className="text-sm text-muted-foreground">Načítání...</p>
              ) : registeredUsers.length === 0 ? (
                <p className="text-sm text-muted-foreground">Zatím není nikdo přihlášený.</p>
              ) : (
                <div className="space-y-2">
                  {registeredUsers.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{user.full_name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-primary">{user.class_name}</p>
                      </div>
                    </div>
                  ))}
                  <p className="text-sm text-muted-foreground mt-2">
                    Celkem přihlášených: {registeredUsers.length}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};