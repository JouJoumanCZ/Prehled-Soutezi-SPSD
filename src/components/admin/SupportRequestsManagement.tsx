import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { Check, Eye } from "lucide-react";

interface SupportRequest {
  id: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export const SupportRequestsManagement = () => {
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { t } = useLanguage();

  const fetchRequests = async () => {
    try {
      const { data, error } = await supabase
        .from("support_requests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error("Error fetching support requests:", error);
      toast({
        title: "Chyba",
        description: "Nepodařilo se načíst žádosti o podporu",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleMarkAsResolved = async (requestId: string) => {
    try {
      const { error } = await supabase
        .from("support_requests")
        .update({ status: "resolved" })
        .eq("id", requestId);

      if (error) throw error;

      toast({
        title: "Vyřešeno",
        description: "Žádost byla označena jako vyřešená",
      });

      fetchRequests();
    } catch (error) {
      console.error("Error updating request:", error);
      toast({
        title: "Chyba",
        description: "Nepodařilo se aktualizovat žádost",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (requestId: string) => {
    try {
      const { error } = await supabase
        .from("support_requests")
        .delete()
        .eq("id", requestId);

      if (error) throw error;

      toast({
        title: "Smazáno",
        description: "Žádost byla smazána",
      });

      fetchRequests();
    } catch (error) {
      console.error("Error deleting request:", error);
      toast({
        title: "Chyba",
        description: "Nepodařilo se smazat žádost",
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
        <CardTitle>Žádosti o podporu</CardTitle>
        <CardDescription>
          Seznam všech žádostí o podporu od uživatelů
        </CardDescription>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            Žádné žádosti o podporu
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Datum</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Předmět</TableHead>
                <TableHead>Zpráva</TableHead>
                <TableHead>Stav</TableHead>
                <TableHead>Akce</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell>
                    {format(new Date(request.created_at), "d. M. yyyy HH:mm", {
                      locale: cs,
                    })}
                  </TableCell>
                  <TableCell>{request.email}</TableCell>
                  <TableCell className="font-medium">{request.subject}</TableCell>
                  <TableCell className="max-w-xs">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-auto py-1 px-2 font-normal">
                          <span className="truncate max-w-[200px] block">
                            {request.message}
                          </span>
                          <Eye className="h-4 w-4 ml-2 flex-shrink-0" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>{request.subject}</DialogTitle>
                          <DialogDescription>
                            Od: {request.email} • {format(new Date(request.created_at), "d. M. yyyy HH:mm", {
                              locale: cs,
                            })}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="mt-4 whitespace-pre-wrap">
                          {request.message}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        request.status === "resolved" ? "default" : "secondary"
                      }
                    >
                      {request.status === "resolved" ? "Vyřešeno" : "Čeká"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      {request.status !== "resolved" ? (
                        <Button
                          size="sm"
                          onClick={() => handleMarkAsResolved(request.id)}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Vyřešit
                        </Button>
                      ) : (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="destructive"
                            >
                              Smazat
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Smazat žádost?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Opravdu chcete smazat tuto žádost? Tuto akci nelze vrátit zpět.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Zrušit</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(request.id)}>
                                Smazat
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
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
