import { createContext, useContext, useState, useMemo } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'clinic.auth';

// Session lives in memory (React state). We mirror it to sessionStorage so a
// page refresh within the same tab keeps the user signed in; closing the tab
// clears it.
function loadInitial() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadInitial);

  const value = useMemo(() => {
    const signIn = (data) => {
      const next = { token: data.token, username: data.username, role: data.role };
      setAuth(next);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    };
    const signOut = () => {
      setAuth(null);
      sessionStorage.removeItem(STORAGE_KEY);
    };
    return {
      token: auth?.token ?? null,
      username: auth?.username ?? null,
      role: auth?.role ?? null,
      isAuthenticated: Boolean(auth?.token),
      signIn,
      signOut,
    };
  }, [auth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
