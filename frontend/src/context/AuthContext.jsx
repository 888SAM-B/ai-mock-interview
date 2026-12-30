import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';
import { TOKEN_STORAGE_KEY } from '../api/axiosClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(true);
  const [appConfig, setAppConfig] = useState({
    googleOAuthEnabled: false,
    geminiConfigured: true,
    maxResumeSizeMb: 5,
  });

  const persistAuth = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const cfg = await authApi.getConfig();
        if (active && cfg) setAppConfig(cfg);
      } catch {
        // Non-blocking config check
      }

      const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!stored) {
        if (active) setLoading(false);
        return;
      }

      try {
        const me = await authApi.me();
        if (active) {
          setUser(me);
          setToken(stored);
        }
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (active) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    bootstrap();

    const handleUnauthorized = () => logout();
    window.addEventListener('intervai:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('intervai:unauthorized', handleUnauthorized);
    };
  }, [logout]);

  const register = useCallback(
    async ({ name, email, password }) => {
      const data = await authApi.register({ name, email, password });
      persistAuth(data.token, data.user);
      return data.user;
    },
    [persistAuth]
  );

  const login = useCallback(
    async ({ email, password }) => {
      const data = await authApi.login({ email, password });
      persistAuth(data.token, data.user);
      return data.user;
    },
    [persistAuth]
  );

  const loginWithGoogle = useCallback(
    async (credential) => {
      const data = await authApi.googleAuth(credential);
      persistAuth(data.token, data.user);
      return data.user;
    },
    [persistAuth]
  );

  const value = {
    user,
    token,
    loading,
    appConfig,
    isAuthenticated: Boolean(user && token),
    register,
    login,
    loginWithGoogle,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside an AuthProvider');
  return ctx;
};
