import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await authApi.me();
      setUser(currentUser);
      setSessionExpired(false);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setSessionExpired(true);
    };
    window.addEventListener('byahero:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('byahero:unauthorized', handleUnauthorized);
  }, []);

  const login = async (credentials) => {
    const loggedInUser = await authApi.login(credentials);
    setSessionExpired(false);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (payload) => {
    const registeredUser = await authApi.register(payload);
    setSessionExpired(false);
    setUser(registeredUser);
    return registeredUser;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setSessionExpired(false);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, sessionExpired, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
