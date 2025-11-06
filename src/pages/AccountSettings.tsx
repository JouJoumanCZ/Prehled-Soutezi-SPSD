import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Link, Unlink } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export const AccountSettings = () => {
  const [loading, setLoading] = useState(false);
  const [linkedAccounts, setLinkedAccounts] = useState<string[]>([]);
  const { toast } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    fetchLinkedAccounts();
    
    // Check for OAuth callback success
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('code')) {
      toast({
        title: t("common.success"),
        description: t("account.linkSuccess"),
      });
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const fetchLinkedAccounts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.identities) {
        const providers = user.identities.map(identity => identity.provider);
        setLinkedAccounts(providers);
      }
    } catch (error) {
      console.error('Error fetching linked accounts:', error);
    }
  };

  const linkAccount = async (provider: 'google' | 'azure') => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.linkIdentity({
        provider: provider,
        options: {
          redirectTo: `${window.location.origin}/account-settings`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        }
      });

      if (error) throw error;

      // Update google_auth_enabled in profiles after successful linking
      if (provider === 'google') {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ google_auth_enabled: true })
            .eq('user_id', user.id);

          if (updateError) {
            console.error('Error updating google auth status:', updateError);
          }
        }
      }

      // The user will be redirected to the provider's OAuth page
      // Success message will be shown after redirect back
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error.message || t("account.linkError"),
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const unlinkAccount = async (provider: string) => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const identity = user?.identities?.find(id => id.provider === provider);
      
      if (!identity) {
        throw new Error('Identity not found');
      }

      const { error } = await supabase.auth.unlinkIdentity(identity);

      if (error) throw error;

      await fetchLinkedAccounts();
      toast({
        title: t("common.success"),
        description: t("account.unlinkSuccess").replace("{provider}", provider === 'google' ? 'Google' : 'Microsoft'),
      });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error.message || t("account.unlinkError"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold">{t("account.settings")}</h1>
        <p className="text-muted-foreground mt-2">
          {t("account.description")}
        </p>
      </div>

      <Card className="border-primary/20 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link className="h-5 w-5" />
              {t("account.linkedAccounts")}
            </CardTitle>
            <CardDescription>
              {t("account.linkedDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Google Account */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white font-semibold">
                  G
                </div>
                <div>
                  <p className="font-medium">{t("account.google")}</p>
                  <p className="text-sm text-muted-foreground">
                    {linkedAccounts.includes('google') ? t("account.linked") : t("account.notLinked")}
                  </p>
                </div>
              </div>
              {linkedAccounts.includes('google') ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => unlinkAccount('google')}
                  disabled={loading}
                >
                  <Unlink className="h-4 w-4 mr-2" />
                  {t("account.unlink")}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => linkAccount('google')}
                  disabled={loading}
                >
                  <Link className="h-4 w-4 mr-2" />
                  {t("account.link")}
                </Button>
              )}
            </div>

            {/* Microsoft Account */}
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                  M
                </div>
                <div>
                  <p className="font-medium">{t("account.microsoft")}</p>
                  <p className="text-sm text-muted-foreground">
                    {linkedAccounts.includes('azure') ? t("account.linked") : t("account.notLinked")}
                  </p>
                </div>
              </div>
              {linkedAccounts.includes('azure') ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => unlinkAccount('azure')}
                  disabled={loading}
                >
                  <Unlink className="h-4 w-4 mr-2" />
                  {t("account.unlink")}
                </Button>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {t("account.comingSoon")}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };