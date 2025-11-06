import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { AccountSettings } from "./pages/AccountSettings";
import { ResetPassword } from "./pages/ResetPassword";
import { Login } from "./pages/Login";
import { Profile } from "./pages/Profile";
import { ContestDetailPage } from "./pages/ContestDetailPage";
import { CreateContest } from "./pages/CreateContest";
import { EditContest } from "./pages/EditContest";
import { Contact } from "./pages/Contact";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/souteze/:id" element={<ContestDetailPage />} />
            <Route path="/souteze/:id/upravit" element={<EditContest />} />
            <Route path="/souteze/nova" element={<CreateContest />} />
            <Route path="/kontakt" element={<Contact />} />
            <Route path="/profile/*" element={<Profile />} />
            <Route path="/account-settings" element={<AccountSettings />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
