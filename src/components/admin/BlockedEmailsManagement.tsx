import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { Unlock, Plus } from "lucide-react";
import { z } from "zod";

interface BlockedEmail {
  id: string;
  email: string;
  reason: string | null;
  created_at: string;
}

const emailSchema = z.object({
  email: z.string().trim().email({ message: "Neplatná emailová adresa" }).max(255, { message: "Email musí mít méně než 255 znaků" }),
  reason: z.string().trim().max(500, { message: "Důvod musí mít méně než 500 znaků" }).optional(),
});

export const BlockedEmailsManagement = () => {
  const [blockedEmails, setBlockedEmails] = useState<BlockedEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState("");
  const [newReason, setNewReason] = useState("");
  const { toast } = useToast();

  const fetchBlockedEmails = async () => {
    try {
      const { data, error } = await supabase
        .from("blocked_support_emails")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setBlockedEmails(data || []);
    } catch (error) {
      console.error("Error fetching blocked emails:", error);
      toast({
        title: "Chyba",
        description: "Nepodařilo se načíst blokované emaily",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlockedEmails();
  }, []);

  const handleAddEmail = async () => {
    try {
      const validated = emailSchema.parse({ email: newEmail, reason: newReason });
      
      const { error } = await supabase
        .from("blocked_support_emails")
        .insert({
          email: validated.email,
          reason: validated.reason || "Blokováno administrátorem"
        });

      if (error) throw error;

      toast({
        title: "Email zablokován",
        description: `Email ${validated.email} byl přidán do seznamu blokovaných`,
      });

      setNewEmail("");
      setNewReason("");
      fetchBlockedEmails();
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Chyba validace",
          description: error.errors[0].message,
          variant: "destructive",
        });
      } else {
        console.error("Error adding blocked email:", error);
        toast({
          title: "Chyba",
          description: "Nepodařilo se přidat email do seznamu",
          variant: "destructive",
        });
      }
    }
  };

  const handleUnblockEmail = async (emailId: string, email: string) => {
    try {
      const { error } = await supabase
        .from("blocked_support_emails")
        .delete()
        .eq("id", emailId);

      if (error) throw error;

      toast({
        title: "Email odblokován",
        description: `Email ${email} byl odblokován`,
      });

      fetchBlockedEmails();
    } catch (error) {
      console.error("Error unblocking email:", error);
      toast({
        title: "Chyba",
        description: "Nepodařilo se odblokovat email",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <div>Načítání...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Blokované emaily</CardTitle>
        <CardDescription>
          Seznam emailů zablokovaných od odesílání žádostí o podporu
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="email@priklad.cz"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                maxLength={255}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reason">Důvod (volitelné)</Label>
              <Input
                id="reason"
                type="text"
                placeholder="Důvod blokování"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                maxLength={500}
              />
            </div>
          </div>
          <Button onClick={handleAddEmail} disabled={!newEmail.trim()}>
            <Plus className="h-4 w-4 mr-2" />
            Přidat do seznamu
          </Button>
        </div>

        {blockedEmails.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            Žádné blokované emaily
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Důvod</TableHead>
                <TableHead>Datum zablokování</TableHead>
                <TableHead>Akce</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {blockedEmails.map((blocked) => (
                <TableRow key={blocked.id}>
                  <TableCell className="font-medium">{blocked.email}</TableCell>
                  <TableCell>{blocked.reason || "Bez důvodu"}</TableCell>
                  <TableCell>
                    {format(new Date(blocked.created_at), "d. M. yyyy HH:mm", {
                      locale: cs,
                    })}
                  </TableCell>
                  <TableCell>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="outline">
                          <Unlock className="h-4 w-4 mr-1" />
                          Odblokovat
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Odblokovat email?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Opravdu chcete odblokovat email {blocked.email}?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Zrušit</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleUnblockEmail(blocked.id, blocked.email)}>
                            Odblokovat
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
