import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setAuthToken, setUnauthorizedHandler } from './api';
import { storage } from './storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, token: null, account: null });

  // Restore a saved session
  useEffect(() => {
    (async () => {
      try {
        const token = await storage.get('token');
        const raw = await storage.get('account');
        if (token) setAuthToken(token);
        setState({ loading: false, token, account: raw ? JSON.parse(raw) : null });
      } catch {
        setState({ loading: false, token: null, account: null });
      }
    })();
  }, []);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    await storage.remove('token').catch(() => {});
    await storage.remove('account').catch(() => {});
    setState({ loading: false, token: null, account: null });
  }, []);

  // Server says the token is no longer valid
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
  }, [clearSession]);

  const signIn = useCallback(async (accessCode) => {
    const { token, account } = await api.login(accessCode);
    setAuthToken(token);
    await storage.set('token', token);
    await storage.set('account', JSON.stringify(account));
    setState({ loading: false, token, account });
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // token may already be invalid; still clear locally
    }
    await clearSession();
  }, [clearSession]);

  const value = useMemo(() => ({ ...state, signIn, signOut }), [state, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
