import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export const PORTAL_TOKEN_KEYS = {
  ADMIN: {
    ACCESS: "tour_admin_access_token",
    REFRESH: "tour_admin_refresh_token",
  },
  B2B: {
    ACCESS: "tour_b2b_access_token",
    REFRESH: "tour_b2b_refresh_token",
  },
  CUSTOMER: {
    ACCESS: "tour_access_token",
    REFRESH: "tour_refresh_token",
  },
};

export const TOKEN_STORAGE_KEYS = PORTAL_TOKEN_KEYS.CUSTOMER;
export const TAB_PORTAL_KEY = "tour_tab_portal";

export const resolvePortalScope = (pathname = "", requestUrl = "", search = "") => {
  const path = String(pathname || (typeof window !== "undefined" ? window.location.pathname : ""));
  const query = String(search || (typeof window !== "undefined" ? window.location.search : ""));
  const url = String(requestUrl || "");

  if (url.startsWith("/admin") || path.startsWith("/admin")) {
    return "ADMIN";
  }
  if (url.startsWith("/b2b") || path.startsWith("/b2b")) {
    return "B2B";
  }

  // Only allow B2B context on shared tour details when explicitly opened from the B2B portal
  if (
    typeof window !== "undefined" &&
    path.startsWith("/tours/") &&
    new URLSearchParams(query).get("source") === "b2b" &&
    localStorage.getItem(PORTAL_TOKEN_KEYS.B2B.ACCESS)
  ) {
    return "B2B";
  }

  return "CUSTOMER";
};

export const getPortalKeys = (portal = "CUSTOMER") =>
  PORTAL_TOKEN_KEYS[portal] || PORTAL_TOKEN_KEYS.CUSTOMER;

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const portal = resolvePortalScope(undefined, config.url);
  const keys = getPortalKeys(portal);
  const token = localStorage.getItem(keys.ACCESS);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config._portalScope = portal;
  return config;
});

const refreshPromises = {};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    const isAuthEndpoint =
      originalRequest?.url?.includes("/auth/login") ||
      originalRequest?.url?.includes("/auth/register") ||
      originalRequest?.url?.includes("/auth/refresh");

    if (status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      const portal =
        originalRequest._portalScope ||
        resolvePortalScope(undefined, originalRequest?.url);
      const keys = getPortalKeys(portal);
      const storedRefresh = localStorage.getItem(keys.REFRESH);
      if (!storedRefresh) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        if (!refreshPromises[portal]) {
          refreshPromises[portal] = axios
            .post(`${API_BASE_URL}/auth/refresh`, {
              refreshToken: storedRefresh,
            })
            .then((res) => {
              const { accessToken, refreshToken } = res.data.data;
              localStorage.setItem(keys.ACCESS, accessToken);
              localStorage.setItem(keys.REFRESH, refreshToken);
              return accessToken;
            })
            .finally(() => {
              refreshPromises[portal] = null;
            });
        }

        const newAccessToken = await refreshPromises[portal];
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem(keys.ACCESS);
        localStorage.removeItem(keys.REFRESH);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
