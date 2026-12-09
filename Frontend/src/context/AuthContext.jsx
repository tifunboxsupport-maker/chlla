import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  getPortalKeys,
  resolvePortalScope,
  TAB_PORTAL_KEY,
} from "../services/api";
import { authService } from "../services/auth.service";
import { b2bService } from "../services/b2b.service";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { pathname, search } = useLocation();
  const activePortal = resolvePortalScope(pathname, "", search);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    const keys = getPortalKeys(activePortal);
    const token = localStorage.getItem(keys.ACCESS);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const currentUser = await authService.me();
      setUser(currentUser);
    } catch {
      localStorage.removeItem(keys.ACCESS);
      localStorage.removeItem(keys.REFRESH);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [activePortal]);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const setSession = ({ user: u, accessToken, refreshToken }, explicitPortal) => {
    const portal =
      explicitPortal ||
      (u?.userType === "ADMIN"
        ? "ADMIN"
        : u?.userType === "B2B"
        ? "B2B"
        : "CUSTOMER");
    const keys = getPortalKeys(portal);
    localStorage.setItem(keys.ACCESS, accessToken);
    localStorage.setItem(keys.REFRESH, refreshToken);
    sessionStorage.setItem(TAB_PORTAL_KEY, portal);
    setUser(u);
  };

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    setSession(data);
    return data.user;
  };

  const loginB2B = async (credentials) => {
    const data = await b2bService.login(credentials);
    setSession(data, "B2B");
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    setSession(data, "CUSTOMER");
    return data.user;
  };

  const logout = async () => {
    const portal = resolvePortalScope(pathname);
    const keys = getPortalKeys(portal);
    const refreshToken = localStorage.getItem(keys.REFRESH);
    try {
      if (refreshToken) {
        await authService.logout(refreshToken);
      }
    } catch {
      // Ignore logout network failure; clear local session regardless
    } finally {
      localStorage.removeItem(keys.ACCESS);
      localStorage.removeItem(keys.REFRESH);
      if (sessionStorage.getItem(TAB_PORTAL_KEY) === portal) {
        sessionStorage.removeItem(TAB_PORTAL_KEY);
      }
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        activePortal,
        isAuthenticated: Boolean(user),
        login,
        loginB2B,
        register,
        logout,
        refreshUser: loadCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};
