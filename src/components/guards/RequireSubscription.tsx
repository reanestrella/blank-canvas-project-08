import { Navigate, useLocation } from "react-router-dom";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { Loader2 } from "lucide-react";
import { APP_BRAND_LOGO, APP_BRAND_NAME } from "@/lib/brand";
import { SlowLoadingHint } from "@/components/SlowLoadingHint";
import { TrialExpiredScreen } from "@/components/subscription/TrialExpiredScreen";

interface Props {
  children: React.ReactNode;
}

export function RequireSubscription({ children }: Props) {
  const { user, isLoading: authLoading, hasNoChurch, currentChurchId } = useAuth();
  const { isSuperAdmin } = useSuperAdmin();
  const { isSubscribed, isExpired, isLoading: subLoading } = useSubscription();
  const location = useLocation();

  // Still loading auth or subscription
  if (authLoading || (user && currentChurchId && !hasNoChurch && subLoading)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <div className="rounded-2xl bg-sidebar p-3 shadow-[var(--shadow-lg)]">
          <img src={APP_BRAND_LOGO} alt={APP_BRAND_NAME} className="h-14 w-auto max-w-[220px] object-contain" />
        </div>
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <SlowLoadingHint />
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Super admins bypass subscription check
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  // Sem igreja vinculada real — enviar para o onboarding existente
  if (hasNoChurch) {
    return <Navigate to="/registro" replace />;
  }

  // Perfil/roles ainda indisponíveis por RLS: não bloquear usuário autenticado
  if (!currentChurchId) {
    return <>{children}</>;
  }

  // Trial expirado → tela de bloqueio com CTA para /planos
  if (isExpired) {
    // Permite navegar para /planos sem ficar preso na tela de bloqueio
    if (location.pathname.startsWith("/planos")) {
      return <>{children}</>;
    }
    return <TrialExpiredScreen />;
  }

  // No active subscription and not in trial — redirect to plans
  if (!isSubscribed) {
    return <Navigate to="/planos" replace />;
  }

  return <>{children}</>;
}
