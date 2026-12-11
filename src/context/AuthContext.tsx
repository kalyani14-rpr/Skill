import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import type { PublicUser, UserProfile } from '../types';

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  education: string;
  collegeName: string;
  degree: string;
  branch: string;
  graduationYear: string;
}

interface AuthContextValue {
  token: string | null;
  user: PublicUser | null;
  profile: UserProfile | null;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => void;
  applySession: (session: { token: string; user: PublicUser; profile: UserProfile | null }) => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Token kept strictly in React memory for session security
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('skill2career_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('skill2career_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const applySession = useCallback(
    (session: { token: string; user: PublicUser; profile: UserProfile | null }) => {
      setToken(session.token);
      setUser(session.user);
      setProfile(session.profile);
    },
    []
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await apiRequest<{
        token: string;
        user: PublicUser;
        profile: UserProfile | null;
      }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      applySession(session);
    },
    [applySession]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const session = await apiRequest<{
        token: string;
        user: PublicUser;
        profile: UserProfile | null;
      }>('/api/auth/register', {
        method: 'POST',
        body: input,
      });
      applySession(session);
    },
    [applySession]
  );

  const loginDemo = useCallback(async () => {
    const session = await apiRequest<{
      token: string;
      user: PublicUser;
      profile: UserProfile | null;
    }>('/api/auth/demo', { method: 'POST' });
    applySession(session);
  }, [applySession]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setProfile(null);
  }, []);

  const refreshMe = useCallback(async () => {
    if (!token) return;
    const data = await apiRequest<{ user: PublicUser; profile: UserProfile | null }>(
      '/api/auth/me',
      { token }
    );
    setUser(data.user);
    setProfile(data.profile);
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        profile,
        theme,
        toggleTheme,
        login,
        register,
        loginDemo,
        logout,
        applySession,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
