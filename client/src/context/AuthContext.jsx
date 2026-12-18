import { useCallback, useEffect, useState } from 'react';
import { startRead } from '../services/api.js';
import { AuthContext } from '../hooks/useAuth.js';
import { authService } from '../services/authService.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  const restoreSession = useCallback(signal => {
    return authService.me(signal)
      .then(profile => {
        if (!signal?.aborted) setUser(profile);
      })
      .catch(error => {
        if (signal?.aborted) return;
        if (error.response?.status === 401) setUser(null);
        else setUnavailable(true);
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    startRead(controller.signal, () => restoreSession(controller.signal));
    return () => controller.abort();
  }, [restoreSession]);

  const expireSession = useCallback(() => setUser(null), []);

  function refreshUser() {
    setLoading(true);
    setUnavailable(false);
    return restoreSession();
  }

  async function login(credentials) {
    setUser(await authService.login(credentials));
  }

  async function register(fields) {
    setUser(await authService.register(fields));
  }

  async function logout() {
    await authService.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{
      user, isAuthenticated: Boolean(user), loading, unavailable,
      login, register, logout, refreshUser, expireSession,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
