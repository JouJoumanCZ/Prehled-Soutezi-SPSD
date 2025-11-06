import { useNavigate } from "react-router-dom";
import { AuthForm } from "@/components/auth/AuthForm";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/");
      }
      setLoading(false);
    });
  }, [navigate]);

  const handleSuccess = () => {
    navigate("/");
  };

  if (loading) {
    return null;
  }

  return <AuthForm onSuccess={handleSuccess} />;
};
