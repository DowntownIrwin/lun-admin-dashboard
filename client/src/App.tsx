import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { DemoBanner } from "@/components/demo-banner";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, LogIn, ShieldAlert, LogOut, Loader2 } from "lucide-react";
import { useEffect, useRef, useCallback } from "react";
import NotFound from "@/pages/not-found";
import OverviewPage from "@/pages/overview";
import ParticipantsPage from "@/pages/participants";
import VendorsPage from "@/pages/vendors";
import CheckinsPage from "@/pages/checkins";
import { PaymentsIndex, PaymentsYearPage } from "@/pages/payments";

function Router() {
  return (
    <Switch>
      <Route path="/" component={OverviewPage} />
      <Route path="/participants" component={ParticipantsPage} />
      <Route path="/vendors" component={VendorsPage} />
      <Route path="/payments" component={PaymentsIndex} />
      <Route path="/payments/:year" component={PaymentsYearPage} />
      <Route path="/checkins" component={CheckinsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Sparkles className="h-8 w-8" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl" data-testid="text-login-title">Light Up Norwin</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">Admin Dashboard</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-sm text-muted-foreground">
            Sign in with your authorized Google account to manage the Light Up Norwin event.
          </p>
          <Button asChild className="w-full" data-testid="button-login">
            <a href="/api/login">
              <LogIn className="mr-2 h-4 w-4" />
              Sign in
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function ForbiddenPage() {
  const { user, logout } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-destructive text-destructive-foreground">
              <ShieldAlert className="h-8 w-8" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl" data-testid="text-forbidden-title">Access Denied</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-sm text-muted-foreground">
            This dashboard is restricted to authorized administrators only. 
            You are signed in as <strong>{user?.email || "unknown"}</strong>, which does not have admin access.
          </p>
          <Button 
            variant="outline" 
            className="w-full" 
            onClick={() => logout()} 
            data-testid="button-logout-forbidden"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

const ADMIN_EMAIL = "lightupnorwin@gmail.com";

const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes

function DashboardLayout() {
  const { data: config } = useQuery<{ isDemoMode: boolean }>({
    queryKey: ["/api/config"],
    staleTime: Infinity,
  });

  const { user, logout } = useAuth();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      logout();
    }, INACTIVITY_TIMEOUT);
  }, [logout]);

  useEffect(() => {
    const events = ["mousedown", "keydown", "scroll", "touchstart", "mousemove"];
    const handler = () => resetTimer();
    events.forEach((e) => window.addEventListener(e, handler, { passive: true }));
    resetTimer();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((e) => window.removeEventListener(e, handler));
    };
  }, [resetTimer]);

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar user={user} onLogout={() => logout()} />
        <div className="flex flex-col flex-1 overflow-hidden">
          <DemoBanner visible={config?.isDemoMode ?? false} />
          <header className="flex items-center justify-between gap-2 p-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => logout()} 
                data-testid="button-header-logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </header>
          <main className="flex-1 overflow-auto bg-muted/30">
            <Router />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AuthGate() {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  if (user?.email?.toLowerCase() !== ADMIN_EMAIL) {
    return <ForbiddenPage />;
  }

  return <DashboardLayout />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="light-up-norwin-theme">
        <TooltipProvider>
          <AuthGate />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
