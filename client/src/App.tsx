import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home-page";
import AuthPage from "@/pages/auth-page";
import AdminLogin from "@/pages/admin-login";
import AdminPanel from "@/pages/admin-panel";
import { ProtectedRoute } from "./lib/protected-route";
import { AuthProvider, useAuth } from "./hooks/use-auth";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import DotGrid from "./components/DotGrid";
import { AIChat } from "./components/AIChat";

function AppContent() {
  const { theme } = useTheme();
  const { user } = useAuth();
  
  return (
    <div className="relative min-h-screen">
      {theme === 'dark' && (
        <div className="fixed inset-0 z-0">
          <DotGrid
            dotSize={5}
            gap={28}
            baseColor="rgba(59, 130, 246, 0.4)"
            activeColor="rgba(147, 51, 234, 1.0)"
            proximity={160}
            shockRadius={220}
            shockStrength={8}
            resistance={500}
            returnDuration={1.5}
          />
        </div>
      )}
      <div className="relative z-10">
        <Router />
      </div>
      {user && <AIChat />}
      <Toaster />
    </div>
  );
}

function Router() {
  return (
    <Switch>
      {/* Protected home route */}
      <ProtectedRoute path="/" component={HomePage} />
      
      {/* Public auth route */}
      <Route path="/auth" component={AuthPage} />
      
      {/* Admin routes */}
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin" component={AdminPanel} />
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
