import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { MotionConfig } from "framer-motion";
import { AppShell } from "@/components/layout/AppShell";
import { ArticlesProvider } from "@/context/ArticlesContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CategoriesProvider } from "@/context/CategoriesContext";
import { ToastProvider } from "@/context/ToastContext";
import { UIProvider } from "@/context/UIContext";
import { isSupabaseConfigured } from "@/lib/supabase";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage, NewPasswordScreen } from "@/pages/LoginPage";
import { SalesPage } from "@/pages/SalesPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { StockPage } from "@/pages/StockPage";
import { FullScreenLoader, NotMemberScreen, SetupMissingScreen } from "@/pages/StatusScreens";

function ProtectedApp() {
  const { user, loading, role, recovery } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (recovery) return <NewPasswordScreen />;
  if (!user) return <Navigate to="/connexion" replace />;
  if (role === undefined) return <FullScreenLoader />;
  if (role === null) return <NotMemberScreen />;
  return (
    <CategoriesProvider>
      <ArticlesProvider>
        <UIProvider>
          <AppShell />
        </UIProvider>
      </ArticlesProvider>
    </CategoriesProvider>
  );
}

/** Lien « mot de passe oublié » : la session de récupération est ouverte par le lien. */
function RecoveryRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/connexion" replace />;
  return <NewPasswordScreen />;
}

export default function App() {
  if (!isSupabaseConfigured) return <SetupMissingScreen />;
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/connexion" element={<LoginPage />} />
              <Route path="/nouveau-mot-de-passe" element={<RecoveryRoute />} />
              <Route element={<ProtectedApp />}>
                <Route index element={<DashboardPage />} />
                <Route path="stock" element={<StockPage />} />
                <Route path="ventes" element={<SalesPage />} />
                <Route path="reglages" element={<SettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
