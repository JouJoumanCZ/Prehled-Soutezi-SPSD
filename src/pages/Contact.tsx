import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

export const Contact = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailEnabled, setEmailEnabled] = useState(true);

  useEffect(() => {
    const checkEmailSettings = async () => {
      const { data } = await supabase
        .from('email_settings')
        .select('sending_enabled')
        .single();
      
      if (data) {
        setEmailEnabled(data.sending_enabled);
      }
    };
    
    checkEmailSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!emailEnabled) {
      toast({
        title: t("common.error"),
        description: t("contact.emailDisabled"),
        variant: "destructive",
      });
      return;
    }
    
    if (!subject.trim() || !message.trim()) {
      toast({
        title: "Chyba",
        description: "Vyplňte prosím všechna pole",
        variant: "destructive",
      });
      return;
    }

    if (message.trim().length < 50) {
      toast({
        title: "Chyba",
        description: "Zpráva musí obsahovat alespoň 50 znaků",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Chyba",
          description: "Musíte být přihlášení",
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      // Check if email is blocked
      const { data: blockedEmail } = await supabase
        .from("blocked_support_emails")
        .select("*")
        .eq("email", user.email)
        .maybeSingle();

      if (blockedEmail) {
        toast({
          title: "Email blokován",
          description: "Váš email byl zablokován pro odesílání podpory. Kontaktujte administrátora.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Check daily limit (2 messages per 24 hours)
      const oneDayAgo = new Date();
      oneDayAgo.setHours(oneDayAgo.getHours() - 24);
      
      const { data: recentMessages, error: countError } = await supabase
        .from("support_requests")
        .select("id")
        .eq("user_id", user.id)
        .gte("created_at", oneDayAgo.toISOString());

      if (countError) throw countError;

      if (recentMessages && recentMessages.length >= 2) {
        toast({
          title: "Limit překročen",
          description: "Překročili jste denní limit 2 zpráv. Zkuste to prosím zítra.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Insert support request into database
      const { error } = await supabase
        .from("support_requests")
        .insert({
          user_id: user.id,
          email: user.email || "",
          subject: subject.trim(),
          message: message.trim(),
          status: "pending"
        });

      if (error) throw error;

      toast({
        title: "Zpráva odeslána",
        description: "Vaše zpráva byla úspěšně odeslána. Brzy se vám ozveme.",
      });

      setSubject("");
      setMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Chyba",
        description: "Nepodařilo se odeslat zprávu. Zkuste to prosím znovu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-6 gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Zpět
        </Button>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="text-2xl">Kontaktujte nás</CardTitle>
            <CardDescription>
              Máte otázku nebo potřebujete pomoc? Napište nám zprávu.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!emailEnabled && (
              <Alert variant="destructive" className="mb-6">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <strong>{t("contact.emailDisabledTitle")}</strong>
                  <br />
                  {t("contact.emailDisabled")}
                </AlertDescription>
              </Alert>
            )}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="subject">Předmět</Label>
                <Input
                  id="subject"
                  placeholder="O čem chcete psát?"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Zpráva</Label>
                <Textarea
                  id="message"
                  placeholder="Napište nám svou zprávu..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={8}
                  maxLength={1000}
                  required
                />
                <p className="text-sm text-muted-foreground text-right">
                  {message.length}/1000 znaků (minimum 50)
                </p>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={loading || !emailEnabled}
              >
                {loading ? "Odesílání..." : !emailEnabled ? "Odesílání zakázáno" : "Odeslat zprávu"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
