import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";

interface AuthFormProps {
  onSuccess: () => void;
}

export const AuthForm = ({ onSuccess }: AuthFormProps) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isResetPassword, setIsResetPassword] = useState(false);
  const [showUnregisteredView, setShowUnregisteredView] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [classId, setClassId] = useState("");
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' });
  const [emailEnabled, setEmailEnabled] = useState(true);
  const { toast } = useToast();
  const { t } = useLanguage();
  const cleanupTriggered = useRef(false);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    // Fetch available classes
    const fetchClasses = async () => {
      const { data } = await supabase
        .from('classes')
        .select('id, name')
        .order('name');
      if (data) setClasses(data);
    };
    fetchClasses();

    // Check email settings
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

    // Listen for Google OAuth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Auth state change handled
      if (event === 'SIGNED_IN' && session?.user) {
        if (cleanupTriggered.current) return;
        cleanupTriggered.current = true;

        const hasGoogleIdentity = !!session.user.identities?.find((i) => i.provider === 'google');

        // Always call cleanup on sign-in; server decides what to do
        setTimeout(async () => {
          try {
            const { data } = await supabase.functions.invoke('cleanup-google-accounts', {
              body: { userId: session.user.id }
            });

            if (data?.deleted) {
              await supabase.auth.signOut();
              toast({
                title: 'Přihlášení odmítnuto',
                description: 'Neaprobovaný Google účet byl odstraněn. Přihlaste se prosím emailem a heslem a vyčkejte na schválení.',
                variant: 'destructive',
              });
              setShowUnregisteredView(true);
              return;
            }

            if (hasGoogleIdentity) {
              // For Google sign-ins, enforce approval & google flag
              const { data: profile } = await supabase
                .from('profiles')
                .select('approved, google_auth_enabled')
                .eq('user_id', session.user.id)
                .maybeSingle();

              if (!profile?.approved || !profile?.google_auth_enabled) {
                await supabase.auth.signOut();
                toast({
                  title: t('auth.unregistered'),
                  description: t('auth.unregisteredDesc'),
                  variant: 'destructive',
                });
                setShowUnregisteredView(true);
                return;
              }

              setShowUnregisteredView(false);
              onSuccessRef.current?.();
            } else {
              // Email/password flow proceeds normally
              onSuccessRef.current?.();
            }
          } catch (_) {
            // If something goes wrong, sign out to be safe on Google, but allow email login
            if (hasGoogleIdentity) {
              await supabase.auth.signOut();
              toast({
                title: t('common.error'),
                description: t('auth.unregisteredDesc'),
                variant: 'destructive',
              });
              setShowUnregisteredView(true);
            } else {
              onSuccessRef.current?.();
            }
          }
        }, 50);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  const checkPasswordStrength = (password: string) => {
    let score = 0;
    let feedback = '';
    
    if (password.length >= 8) score += 1;
    if (/[a-z]/.test(password)) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^a-zA-Z\d]/.test(password)) score += 1;
    
    if (score < 3) {
      feedback = t('auth.passwordWeak');
    } else if (score < 4) {
      feedback = t('auth.passwordMedium');
    } else {
      feedback = t('auth.passwordStrong');
    }
    
    setPasswordStrength({ score, feedback });
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
        }
      });

      if (error) throw error;
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
      setLoading(false);
    }
    // Loading state will be handled by auth state change listener
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await supabase.auth.signOut();
      setShowUnregisteredView(false);
      setLoading(false);
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isResetPassword) {
        if (!emailEnabled) {
          toast({
            title: t("common.error"),
            description: t("auth.emailDisabled"),
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        
        if (error) {
          // Handle rate limit error specifically
          if (error.message.includes('rate limit') || error.message.includes('Email rate limit exceeded')) {
            toast({
              title: t("common.error"),
              description: t("auth.rateLimitError"),
              variant: "destructive",
            });
            setLoading(false);
            return;
          }
          throw error;
        }
        
        toast({
          title: t("common.success"),
          description: t("auth.sendResetEmail"),
        });
        setIsResetPassword(false);
        setIsLogin(true);
      } else if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (error) throw error;
        
        toast({
          title: t("common.success"),
          description: t("auth.loginButton"),
        });
        onSuccess();
      } else {
        if (!classId) {
          toast({
            title: t("common.error"),
            description: t("auth.selectClass"),
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Get selected class name to check if it's teacher
        const selectedClass = classes.find(c => c.id === classId);
        const isTeacher = selectedClass?.name === "učitel";

        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: fullName,
              class_id: classId, // Pass class_id in metadata for trigger
            },
          },
        });
        
        if (authError) throw authError;

        // Update profile with class_id (trigger will handle approval automatically)
        if (authData.user) {
          const { error: profileError } = await supabase
            .from('profiles')
            .update({ 
              class_id: classId,
              full_name: fullName,
            })
            .eq('user_id', authData.user.id);

          if (profileError) {
            console.error('Error updating profile:', profileError);
          }

          // Assign student role by default (teachers get role after approval)
          if (!isTeacher) {
            const { error: roleError } = await supabase
              .from("user_roles")
              .insert({ user_id: authData.user.id, role: "student" });

            if (roleError) {
              console.error("Error assigning role:", roleError);
            }
          }
        }
        
        toast({
          title: t("common.success"),
          description: isTeacher
            ? t("auth.registrationSuccessTeacher")
            : t("auth.registrationSuccess"),
        });
      }
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (showUnregisteredView) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-primary-glow to-accent p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-destructive">
              {t("auth.unregistered")}
            </CardTitle>
            <CardDescription>
              {t("auth.unregisteredDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleSignOut}
              className="w-full" 
              disabled={loading}
            >
              {loading ? t("auth.signingOut") : t("auth.signOut")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-primary-glow to-accent p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {isResetPassword ? t("auth.resetPassword") : (isLogin ? t("auth.login") : t("auth.register"))}
          </CardTitle>
          <CardDescription>
            {isResetPassword 
              ? t("auth.sendResetEmail")
              : (isLogin 
                ? t("admin.description")
                : t("auth.register")
              )
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && !isResetPassword && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">{t("auth.fullName")}</Label>
                  <Input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required={!isLogin}
                    placeholder={t("auth.fullNamePlaceholder")}
                    className="placeholder:text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="class">{t("auth.class")}</Label>
                  <Select value={classId} onValueChange={setClassId} required>
                    <SelectTrigger>
                      <SelectValue placeholder={t("auth.selectClass")} />
                    </SelectTrigger>
                    <SelectContent>
                      {classes.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder={t("auth.emailPlaceholder")}
              />
            </div>
            
            {!isResetPassword && (
              <div className="space-y-2">
                <Label htmlFor="password">{t("auth.password")}</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (!isLogin) checkPasswordStrength(e.target.value);
                  }}
                  required
                  placeholder={t("auth.passwordPlaceholder")}
                  minLength={8}
                />
                {!isLogin && password && (
                  <div className="text-xs">
                    <div className={`${
                      passwordStrength.score < 3 ? 'text-destructive' : 
                      passwordStrength.score < 4 ? 'text-yellow-600' : 
                      'text-green-600'
                    }`}>
                      {passwordStrength.feedback}
                    </div>
                    <div className="flex gap-1 mt-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`h-1 w-4 rounded ${
                            level <= passwordStrength.score 
                              ? passwordStrength.score < 3 ? 'bg-destructive' :
                                passwordStrength.score < 4 ? 'bg-yellow-500' : 'bg-green-500'
                              : 'bg-muted'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <Button 
              type="submit" 
              className="w-full" 
              disabled={loading}
            >
              {loading ? t("auth.loading") : (
                isResetPassword ? t("auth.sendResetEmail") : 
                (isLogin ? t("auth.loginButton") : t("auth.registerButton"))
              )}
            </Button>
          </form>
          
          {isLogin && !isResetPassword && (
            <>
              <div className="relative my-4">
                <Separator />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="bg-card px-2 text-muted-foreground text-sm">{t("auth.or")}</span>
                </div>
              </div>
              
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleGoogleSignIn}
                disabled={loading}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {t("auth.googleSignIn")}
              </Button>
            </>
          )}
          
          <div className="mt-4 text-center space-y-2">
            {!isResetPassword && (
              <>
                <Button
                  variant="ghost"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-sm"
                >
                  {isLogin 
                    ? t("auth.noAccount") 
                    : t("auth.hasAccount")
                  }
                </Button>
                
                {isLogin && (
                  <div>
                    <Button
                      variant="ghost"
                      onClick={() => setIsResetPassword(true)}
                      className="text-sm text-muted-foreground"
                    >
                      {t("auth.forgotPassword")}
                    </Button>
                  </div>
                )}
              </>
            )}
            
            {isResetPassword && (
              <Button
                variant="ghost"
                onClick={() => {
                  setIsResetPassword(false);
                  setIsLogin(true);
                }}
                className="text-sm"
              >
                {t("auth.backToLogin")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};