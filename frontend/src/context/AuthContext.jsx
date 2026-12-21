import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8888';
const PROACTIVE_REFRESH_MS = 13 * 60 * 1000; // Refresh 2 min before 15m access token expires
const STALE_AFTER_MS = 12 * 60 * 1000;
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalMode, setAuthModalMode] = useState(null); // null | 'login' | 'signup' | 'phone'
  const lastRefreshedAtRef = useRef(0);
  const refreshPromiseRef = useRef(null);

  const clearClientSession = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    lastRefreshedAtRef.current = 0;
  }, []);

  const refreshAccessToken = useCallback(async () => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const promise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        if (!res.ok) {
          return null;
        }
        const data = await res.json();
        if (!data?.accessToken) {
          return null;
        }
        localStorage.setItem('token', data.accessToken);
        lastRefreshedAtRef.current = Date.now();
        setToken(data.accessToken);
        if (data.user) {
          setUser(data.user);
        }
        return data;
      } catch {
        return null;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    refreshPromiseRef.current = promise;
    return promise;
  }, []);

  // Restore session on initial app load: try stored accessToken, fall back to httpOnly refresh cookie
  useEffect(() => {
    let cancelled = false;

    async function hydrateSession() {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        try {
          const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
            headers: { Authorization: `Bearer ${storedToken}` },
          });
          if (res.ok) {
            const data = await res.json();
            if (!cancelled) {
              setToken(storedToken);
              setUser(data.user || null);
              lastRefreshedAtRef.current = Date.now();
              setLoading(false);
            }
            return;
          }
        } catch {
          // Fall through to refresh attempt
        }
      }

      const refreshed = await refreshAccessToken();
      if (!cancelled) {
        if (!refreshed) {
          clearClientSession();
        }
        setLoading(false);
      }
    }

    hydrateSession();
    return () => {
      cancelled = true;
    };
  }, [clearClientSession, refreshAccessToken]);

  // Proactively refresh the 15m access token while logged in and when returning to an idle tab
  useEffect(() => {
    if (!user) return;

    const intervalId = setInterval(() => {
      refreshAccessToken();
    }, PROACTIVE_REFRESH_MS);

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        const elapsed = Date.now() - lastRefreshedAtRef.current;
        if (elapsed >= STALE_AFTER_MS) {
          refreshAccessToken();
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, refreshAccessToken]);

  function loginSession(accessToken, userData) {
    localStorage.setItem('token', accessToken);
    lastRefreshedAtRef.current = Date.now();
    setToken(accessToken);
    setAuthModalMode(null);
    if (userData) {
      setUser(userData);
    }
  }

  async function logout() {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Always clear local state even if network fails
    }
    clearClientSession();
  }

  function openAuthModal(mode = 'login') {
    setAuthModalMode(mode);
  }

  function closeAuthModal() {
    setAuthModalMode(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        loginSession,
        refreshAccessToken,
        logout,
      }}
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
