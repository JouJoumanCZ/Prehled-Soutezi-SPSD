import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RefreshCw, Mail, AlertCircle, Ban, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

interface BrevoStats {
  totalLimit: number;
  used: number;
  remaining: number;
  planType: string;
}

export const BrevoStats = () => {
  const [stats, setStats] = useState<BrevoStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchStats = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('brevo-stats');
      
      if (error) throw error;
      
      setStats(data);
    } catch (error) {
      console.error('Error fetching Brevo stats:', error);
      toast({
        title: "Chyba",
        description: "Nepodařilo se načíst statistiky Brevo",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchEmailSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('email_settings')
        .select('*')
        .single();
      
      if (error) throw error;
      
      if (data) {
        setEmailEnabled(data.sending_enabled);
        setSettingsId(data.id);
      }
    } catch (error) {
      console.error('Error fetching email settings:', error);
    }
  };

  const toggleEmailSending = async (enable: boolean) => {
    if (!settingsId) return;
    
    try {
      const { error } = await supabase
        .from('email_settings')
        .update({
          sending_enabled: enable,
          disabled_reason: enable ? null : 'Překročen denní limit emailů',
          disabled_at: enable ? null : new Date().toISOString(),
        })
        .eq('id', settingsId);
      
      if (error) throw error;
      
      setEmailEnabled(enable);
      await fetchStats();
      
      toast({
        title: enable ? "Odesílání emailů povoleno" : "Odesílání emailů zakázáno",
        description: enable 
          ? "Uživatelé mohou opět odesílat emaily" 
          : "Všechny formuláře pro odesílání emailů jsou nyní zablokovány",
      });
    } catch (error) {
      console.error('Error toggling email sending:', error);
      toast({
        title: "Chyba",
        description: "Nepodařilo se změnit stav odesílání emailů",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchStats();
    fetchEmailSettings();
    
    // Auto refresh every 5 minutes
    const interval = setInterval(() => {
      fetchStats();
      fetchEmailSettings();
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const usagePercentage = stats ? (stats.used / stats.totalLimit) * 100 : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Brevo Email Statistiky
            </CardTitle>
            <CardDescription>
              Sledování zbývajícího limitu odeslaných emailů
            </CardDescription>
          </div>
          <Button
            onClick={() => {
              fetchStats();
              fetchEmailSettings();
            }}
            disabled={loading}
            variant="outline"
            size="icon"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
          <div className="flex items-center gap-2">
            {emailEnabled ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : (
              <Ban className="h-5 w-5 text-red-600" />
            )}
            <div>
              <p className="font-semibold">
                {emailEnabled ? "Odesílání emailů povoleno" : "Odesílání emailů zakázáno"}
              </p>
              <p className="text-sm text-muted-foreground">
                {emailEnabled 
                  ? "Všechny formuláře fungují normálně" 
                  : "Uživatelé vidí varování při pokusu o odeslání"}
              </p>
            </div>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant={emailEnabled ? "destructive" : "default"}>
                {emailEnabled ? (
                  <>
                    <Ban className="h-4 w-4 mr-2" />
                    Zakázat odesílání
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Povolit odesílání
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {emailEnabled ? "Zakázat odesílání emailů?" : "Povolit odesílání emailů?"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {emailEnabled 
                    ? "Tímto zakážete všem uživatelům odesílání emailů přes kontaktní formuláře a žádosti o podporu. Zobrazí se jim varování o přečerpaném limitu."
                    : "Tímto opět povolíte uživatelům odesílat emaily přes všechny formuláře v aplikaci."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Zrušit</AlertDialogCancel>
                <AlertDialogAction onClick={() => toggleEmailSending(!emailEnabled)}>
                  Potvrdit
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {stats ? (
          <>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Celkový limit</p>
                <p className="text-2xl font-bold">{stats.totalLimit.toLocaleString()}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Odesláno</p>
                <p className="text-2xl font-bold text-primary">{stats.used.toLocaleString()}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Zbývá</p>
                <p className="text-2xl font-bold text-green-600">{stats.remaining.toLocaleString()}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Využití</span>
                <span className="font-medium">{usagePercentage.toFixed(1)}%</span>
              </div>
              <Progress value={usagePercentage} className="h-2" />
            </div>

            {usagePercentage > 80 && (
              <div className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 p-3 rounded-md">
                <AlertCircle className="h-4 w-4" />
                <span>Pozor! Blížíte se k limitu odesílání emailů.</span>
              </div>
            )}

            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground">
                Typ plánu: {stats.planType}
              </p>
              <p className="text-xs text-muted-foreground">
                Poslední aktualizace: {new Date().toLocaleTimeString('cs-CZ')}
              </p>
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            {loading ? 'Načítání...' : 'Žádná data k zobrazení'}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
