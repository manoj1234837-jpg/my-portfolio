import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import type { AdminUser } from '../types/portfolio';

interface AuthContextValue {
  user: AdminUser | null;
  initialized: boolean;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  setupInitialAdmin: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  initialized: true,
  loading: true,
  refreshAuth: async () => undefined,
  login: async () => undefined,
  setupInitialAdmin: async () => undefined,
  logout: async () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [initialized, setInitialized] = useState(true);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const status = await apiRequest<{
        initialized: boolean;
        authenticated: boolean;
        user: AdminUser | null;
      }>('/api/auth/status');
      setInitialized(status.initialized);
      setUser(status.authenticated ? status.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (identifier: string, password: string) => {
    const res = await apiRequest<{ user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setUser(res.user);
    setInitialized(true);
  };

  const setupInitialAdmin = async (username: string, email: string, password: string) => {
    const res = await apiRequest<{ user: AdminUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
    setUser(res.user);
    setInitialized(true);
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, initialized, loading, refreshAuth, login, setupInitialAdmin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
