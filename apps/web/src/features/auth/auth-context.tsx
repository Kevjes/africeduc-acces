import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiClient, setAccessToken, setUnauthorizedHandler } from '../../lib/api-client';
import type { AuthUser } from '../../lib/types';

interface AuthContextValue {
  user: AuthUser | null;
  isInitializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  setSession: (accessToken: string, user: AuthUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
  }, [clearSession]);

  // Au chargement de l'app, tente de restaurer la session via le refresh token
  // (cookie httpOnly) sans jamais persister de token en localStorage.
  useEffect(() => {
    (async () => {
      try {
        const refreshRes = await apiClient.post<{ accessToken: string }>('/auth/refresh');
        setAccessToken(refreshRes.data.accessToken);
        const meRes = await apiClient.get<AuthUser>('/me');
        setUser(meRes.data);
      } catch {
        clearSession();
      } finally {
        setIsInitializing(false);
      }
    })();
  }, [clearSession]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiClient.post<{ accessToken: string; user: AuthUser }>('/auth/login', {
      email,
      password,
    });
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
  }, []);

  const setSession = useCallback((accessToken: string, sessionUser: AuthUser) => {
    setAccessToken(accessToken);
    setUser(sessionUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, isInitializing, login, setSession, logout }),
    [user, isInitializing, login, setSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé à l\'intérieur de AuthProvider');
  }
  return ctx;
}
