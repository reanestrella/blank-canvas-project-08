import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { queryClient } from "@/lib/queryClient";
import { APP_BRAND_LOGO, APP_BRAND_NAME } from "@/lib/brand";
import { applyInvitationForUser } from "@/lib/authInvitation";
import { clearAuthBrowserCache, createFallbackProfile, ensureUserProfile } from "@/lib/authProfile";
import { getRoleBasedRedirect } from "@/lib/getRoleBasedRedirect";
import { registerPush } from "@/lib/push";
import { SlowLoadingHint } from "@/components/SlowLoadingHint";

interface Profile {
  id: string;
  user_id: string;
  church_id: string | null;
  congregation_id?: string | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url?: string | null;
  member_id?: string | null;
  ministry_network_id?: string | null;
  registration_status?: string | null;
  isFallback?: boolean;
  [key: string]: unknown;
}

interface Church {
  id: string;
  name: string;
  logo_url?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  [key: string]: unknown;
}

interface UserRole {
  role: string;
  church_id: string;
  permissions?: string[] | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  church: Church | null;
  roles: UserRole[];
  currentChurchId: string | null;
  isLoading: boolean;
  hasNoChurch: boolean;
  isAdmin: () => boolean;
  hasRole: (role: string) => boolean;
  hasAnyRole: (...roles: string[]) => boolean;
  refreshUserData: () => Promise<void>;
  refreshChurch: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const PENDING_INVITE_KEY = "pending_invite_token";
const INVITE_APPLYING_KEY = "pending_invite_applying"; // kept only to clear stale values

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div className="rounded-2xl bg-sidebar p-3 shadow-[var(--shadow-lg)]">
        <img src={APP_BRAND_LOGO} alt={APP_BRAND_NAME} className="h-14 w-auto max-w-[220px] object-contain drop-shadow-[0_0_8px_hsl(var(--primary)/0.3)]" />
      </div>
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <div className="space-y-1">
        <p className="font-medium text-foreground">Carregando seu app...</p>
        <p className="text-xs text-muted-foreground">
          desenvolvido por <span className="font-semibold text-primary">{APP_BRAND_NAME.toLowerCase()}</span>
        </p>
      </div>
      <SlowLoadingHint />
    </div>
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [church, setChurch] = useState<Church | null>(null);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isMountedRef = useRef(true);
  const loadSeqRef = useRef(0);
  const inviteInFlightRef = useRef<string | null>(null);

  // Use profile.church_id only if user actually has a role on that church (multi-tenant safety).
  const profileChurchValid = profile?.church_id
    ? roles.some((r) => r.church_id === profile.church_id)
    : false;
  const currentChurchId = (profileChurchValid ? profile?.church_id : null) || roles?.[0]?.church_id || null;
  const hasNoChurch = !isLoading && !!user && !currentChurchId && roles.length === 0 && !profile?.isFallback;

  const resetAuthState = () => {
    setUser(null);
    setSession(null);
    setProfile(null);
    setRoles([]);
    setChurch(null);
  };

  const applyPendingInvitationOnce = async (authUser: User) => {
    if (typeof window === "undefined") return null;

    const pathname = window.location.pathname;
    if (pathname.startsWith("/accept-invite") || pathname.startsWith("/convite")) {
      return null;
    }

    // Clear any stale applying-lock left by a previous page lifecycle that was
    // interrupted mid-flight by a window.location.href navigation.
    sessionStorage.removeItem(INVITE_APPLYING_KEY);

    const token = sessionStorage.getItem(PENDING_INVITE_KEY);
    if (!token) return null;

    // Deduplicate concurrent calls within the same page lifecycle (in-memory only).
    if (inviteInFlightRef.current === token) return null;
    inviteInFlightRef.current = token;

    try {
      const result = await applyInvitationForUser(token, authUser);
      sessionStorage.removeItem(PENDING_INVITE_KEY);
      console.log("[Auth] convite pendente aplicado:", result);
      return result;
    } catch (error) {
      console.error("[Auth] erro ao aplicar convite pendente:", error);
      return null;
    } finally {
      inviteInFlightRef.current = null;
    }
  };

  const fetchUserData = async (authUser: User) => {
    console.log("USER:", authUser);

    let ensuredProfile = createFallbackProfile(authUser) as Profile;

    try {
      ensuredProfile = (await ensureUserProfile(authUser)) as Profile;
    } catch (error) {
      console.error("[Auth] erro garantindo profile, usando fallback:", error);
    }

    const inviteResult = await applyPendingInvitationOnce(authUser);

    const [profileRes, rolesRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", authUser.id).maybeSingle(),
      supabase.from("user_roles").select("role, church_id, permissions").eq("user_id", authUser.id),
    ]);

    let profileData = (profileRes.data as Profile | null) ?? ensuredProfile;
    let rolesData = (rolesRes.data || []) as UserRole[];

    if (profileRes.error) {
      console.error("[Auth] erro buscando profile, mantendo usuário autenticado:", profileRes.error);
      profileData = ensuredProfile;
    }

    if (rolesRes.error) {
      console.error("[Auth] erro buscando roles, seguindo sem bloquear UI:", rolesRes.error);
      rolesData = [];
    }

    // Multi-tenant integrity: prioritize the church where the user holds the highest-privilege role.
    // This prevents stale profile.church_id from leaking data of another tenant when the user is
    // actually pastor/admin of a different church.
    const ROLE_PRIORITY = ["pastor", "admin", "secretario", "tesoureiro", "lider", "membro", "visitante"];
    const sortedRoles = [...rolesData].sort((a, b) => {
      const ai = ROLE_PRIORITY.indexOf(a.role);
      const bi = ROLE_PRIORITY.indexOf(b.role);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
    const primaryRoleChurchId = sortedRoles[0]?.church_id ?? null;

    // Detect mismatch: profile.church_id points to a church where the user has NO role.
    const profileChurchHasRole = profileData?.church_id
      ? rolesData.some((r) => r.church_id === profileData.church_id)
      : false;

    let resolvedChurchId =
      (profileChurchHasRole ? profileData?.church_id : null) ||
      primaryRoleChurchId ||
      profileData?.church_id ||
      inviteResult?.churchId ||
      null;

    // Heal the profile if it points to the wrong tenant.
    if (
      profileData &&
      !profileData.isFallback &&
      resolvedChurchId &&
      profileData.church_id !== resolvedChurchId
    ) {
      const { error } = await supabase
        .from("profiles")
        .update({ church_id: resolvedChurchId } as never)
        .eq("user_id", authUser.id);

      if (error) {
        console.error("[Auth] erro sincronizando church_id no profile, seguindo sem bloquear:", error);
      } else {
        console.log(
          "[Auth] church_id corrigido no profile:",
          profileData.church_id,
          "->",
          resolvedChurchId,
        );
        profileData = { ...profileData, church_id: resolvedChurchId };
      }
    }

    let churchData: Church | null = null;

    if (resolvedChurchId) {
      const { data, error } = await supabase
        .from("churches")
        .select("*")
        .eq("id", resolvedChurchId)
        .maybeSingle();

      if (error) {
        console.error("[Auth] erro buscando igreja, seguindo sem bloquear UI:", error);
      } else {
        churchData = data as Church | null;
      }
    }

    console.log("PROFILE:", profileData);
    console.log("ROLES:", rolesData);
    console.log("CHURCH:", resolvedChurchId);

    return {
      profile: profileData,
      roles: rolesData,
      church: churchData,
    };
  };

  const loadCurrentUser = async (reason: string, nextSession?: Session | null) => {
    const seq = ++loadSeqRef.current;
    // Evita re-render destrutivo (que desmonta modais/AppLayout) quando o
    // Supabase apenas renova token ao voltar a aba/app. Só mostra loading
    // em login real ou carga inicial.
    const isBackgroundRefresh = reason === "TOKEN_REFRESHED" || reason === "USER_UPDATED";
    if (!isBackgroundRefresh) setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.getUser();

      if (error) {
        console.error("[Auth] getUser error:", error);
      }

      const currentUser = data.user;

      if (!currentUser) {
        if (isMountedRef.current && seq === loadSeqRef.current) {
          resetAuthState();
        }
        return;
      }

      const activeSession = nextSession ?? (await supabase.auth.getSession()).data.session;
      const userData = await fetchUserData(currentUser);

      if (!isMountedRef.current || seq !== loadSeqRef.current) return;

      setUser(currentUser);
      setSession(activeSession);
      setProfile(userData.profile);
      setRoles(userData.roles);
      setChurch(userData.church);
      console.log("[Auth] dados carregados:", reason);

      if (["SIGNED_IN", "TOKEN_REFRESHED", "USER_UPDATED"].includes(reason)) {
        const pathname = window.location.pathname;
        if (["/login", "/cadastrar", "/cadastro"].includes(pathname)) {
          const target = getRoleBasedRedirect(userData.roles.map((r) => r.role));
          window.setTimeout(() => {
            window.location.href = target;
          }, 0);
        }
      }
    } catch (error) {
      console.error("Erro fetchUserData:", error);
      if (isMountedRef.current && seq === loadSeqRef.current) {
        setProfile(null);
        setRoles([]);
        setChurch(null);
      }
    } finally {
      if (isMountedRef.current && seq === loadSeqRef.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      console.log("AUTH EVENT:", event);

      if (event === "INITIAL_SESSION") return;

      if (!nextSession?.user) {
        loadSeqRef.current += 1;
        resetAuthState();
        setIsLoading(false);
        return;
      }

      setUser(nextSession.user);
      setSession(nextSession);
      // Só mostra loading em SIGNED_IN; TOKEN_REFRESHED/USER_UPDATED rodam em background.
      if (event === "SIGNED_IN") {
        setIsLoading(true);
        registerPush(supabase);
      }

      window.setTimeout(() => {
        void loadCurrentUser(event, nextSession);
      }, 0);
    });

    void loadCurrentUser("initial");

    return () => {
      isMountedRef.current = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    await clearAuthBrowserCache();
    resetAuthState();
    queryClient.clear();
  };

  const hasRole = (role: string) => roles.some((r) => r.role === role);
  const hasAnyRole = (...checkRoles: string[]) => roles.some((r) => checkRoles.includes(r.role));
  const isAdmin = () => hasAnyRole("pastor", "admin", "secretario");

  const refreshUserData = async () => {
    if (!user) return;
    await loadCurrentUser("manual-refresh", session);
  };

  const refreshChurch = async () => {
    if (!currentChurchId) return;

    const { data, error } = await supabase
      .from("churches")
      .select("*")
      .eq("id", currentChurchId)
      .maybeSingle();

    if (error) {
      console.error("[Auth] erro atualizando igreja:", error);
      return;
    }

    if (data) setChurch(data as Church);
  };

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      session,
      profile,
      church,
      roles,
      currentChurchId,
      isLoading,
      hasNoChurch,
      isAdmin,
      hasRole,
      hasAnyRole,
      refreshUserData,
      refreshChurch,
      signIn,
      signOut,
    }),
    [user, session, profile, church, roles, currentChurchId, isLoading, hasNoChurch]
  );

  return (
    <AuthContext.Provider value={value}>
      {isLoading ? <LoadingScreen /> : children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
