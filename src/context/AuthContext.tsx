import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { AdminRole } from '../types/cms';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
}

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  needsInitialSetup: boolean;
  bootstrapTokenRequired: boolean;
  isCheckingStatus: boolean;
  refreshAuthStatus: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  setupInitialAdmin: (payload: {
    full_name: string;
    email: string;
    password: string;
    bootstrap_token?: string;
  }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [needsInitialSetup, setNeedsInitialSetup] = useState<boolean>(false);
  const [bootstrapTokenRequired, setBootstrapTokenRequired] = useState<boolean>(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState<boolean>(true);

  const refreshAuthStatus = useCallback(async () => {
    setIsCheckingStatus(true);
    try {
      const status = await api.getAuthStatus();
      setNeedsInitialSetup(status.needsInitialSetup);
      setBootstrapTokenRequired(status.bootstrapTokenRequired);
    } catch {
      // Leave defaults on transient failure
    } finally {
      setIsCheckingStatus(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    setToken(res.token);
    setUser(res.user);
    setNeedsInitialSetup(false);
  }, []);

  const setupInitialAdmin = useCallback(
    async (payload: {
      full_name: string;
      email: string;
      password: string;
      bootstrap_token?: string;
    }) => {
      const res = await api.setupInitialAdmin(payload);
      setToken(res.token);
      setUser(res.user);
      setNeedsInitialSetup(false);
    },
    []
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        needsInitialSetup,
        bootstrapTokenRequired,
        isCheckingStatus,
        refreshAuthStatus,
        login,
        setupInitialAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
