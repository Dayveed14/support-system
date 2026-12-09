import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "../lib/api";
import { applyBranding } from "../lib/tenant";

const AuthContext = createContext(null);

// Session = the signed-in user, their organization (null for the platform owner) and its enabled modules
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const applySession = useCallback((data) => {
    if (data?.token) setToken(data.token);
    const next = data ? { user: data.user, organization: data.organization, modules: data.modules || [] } : null;
    setSession(next);
    applyBranding(next?.organization);
    return next;
  }, []);

  const refreshSession = useCallback(async () => {
    const data = await api("/auth/me");
    return applySession(data);
  }, [applySession]);

  useEffect(() => {
    if (!getToken()) {
      setAuthLoading(false);
      return;
    }
    refreshSession()
      .catch(() => { setToken(null); applySession(null); })
      .finally(() => setAuthLoading(false));
  }, [refreshSession, applySession]);

  const wrap = (fn) => async (...args) => {
    try {
      const next = applySession(await fn(...args));
      return { success: true, user: next.user };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const login = wrap((email, password) => api("/auth/login", { method: "POST", body: { email, password } }));
  const register = wrap((organizationSlug, name, email, password) =>
    api("/auth/register", { method: "POST", body: { organizationSlug, name, email, password } }));
  const acceptInvitation = wrap((token, name, password) =>
    api(`/auth/invitations/${token}/accept`, { method: "POST", body: { name, password } }));

  const logout = () => {
    setToken(null);
    applySession(null);
  };

  const hasModule = (key) => Boolean(session?.modules?.includes(key));

  return (
    <AuthContext.Provider value={{
      currentUser: session?.user || null,
      organization: session?.organization || null,
      modules: session?.modules || [],
      hasModule,
      authLoading,
      login,
      register,
      acceptInvitation,
      logout,
      refreshSession,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
