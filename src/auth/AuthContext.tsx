import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AUTH_STORAGE_KEY } from '../lib/apiClient';

type AuthState = {
  token: string;
  username: string;
};

type AuthContextValue = {
  token: string | null;
  username: string | null;
  isAuthenticated: boolean;
  setAuth: (state: AuthState) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const readInitialAuth = (): AuthState | null => {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<AuthState>;
    if (parsed.token && parsed.username) {
      return { token: parsed.token, username: parsed.username };
    }
    return null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const initial = readInitialAuth();
  const [token, setToken] = useState<string | null>(initial?.token ?? null);
  const [username, setUsername] = useState<string | null>(initial?.username ?? null);

  const setAuth = (state: AuthState) => {
    setToken(state.token);
    setUsername(state.username);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state));
  };

  const logout = () => {
    setToken(null);
    setUsername(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      username,
      isAuthenticated: Boolean(token),
      setAuth,
      logout,
    }),
    [token, username],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};
