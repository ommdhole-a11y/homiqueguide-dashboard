import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const a = await api.me();
      setAccount(a);
      return a;
    } catch {
      setAccount(null);
      return null;
    }
  }, []);

  useEffect(() => {
    Promise.all([refresh(), api.config().then(setConfig).catch(() => setConfig({}))]).finally(() => setLoading(false));
  }, [refresh]);

  // Remembered on *.homiqueguide.com: "Post property" sends people who have an
  // account to log in, and first-time visitors to sign up.
  useEffect(() => {
    if (!account) return;
    const h = window.location.hostname;
    const domain = h.includes('.') && !/^[\d.]+$/.test(h) ? `; domain=${h.split('.').slice(-2).join('.')}` : '';
    document.cookie = `hq_known=1; path=/; max-age=31536000; samesite=lax${domain}`;
  }, [account]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setAccount(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ account, setAccount, config, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
