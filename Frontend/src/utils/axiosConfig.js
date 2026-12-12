import axios from "axios";

export const base_url = process.env.REACT_APP_API_URL || "http://localhost:5000/api/";

// ONE axios instance for every API call in this app.
//
// Before, each service passed a `config` object whose Authorization header was
// built once, when the module first loaded. After logging in (or after the
// token was refreshed) the header still held the old value until a full page
// reload, so requests went out with no token or an expired one (B19/B20).
// Now an interceptor reads the token from localStorage on every request.
//
// withCredentials: the refresh token lives in an httpOnly cookie that the
// browser only sends and stores on cross-origin requests when this is set.

const STORAGE_KEY = "customer";
const LOGIN_PATH = "/login";

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
};

const saveToken = (token) => {
  const user = getStoredUser();
  if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...user, token }));
  // The login reducer also keeps a copy under "token".
  if (localStorage.getItem("token")) localStorage.setItem("token", token);
};

export const clearSession = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem("token");
};

// Reads the payload of a JWT (no signature check: that is the server's job).
// Used only for UX decisions such as route guards.
export const decodeToken = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
};

// The message to show the user. Thunks reject with this string instead of the
// axios error object, which is not serializable (Redux warned about it) and
// made every page dig into error.response.data.message itself.
export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  (error?.response ? "Something went wrong. Please try again." : "") ||
  (error?.request ? "Cannot reach the server. Check your connection." : "") ||
  error?.message ||
  "Something went wrong. Please try again.";

// The refresh cookie lives 3 days. An access token that expired longer ago
// than that cannot be renewed any more, so the user has to log in again.
const REFRESH_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

// True when the stored login can still be used (directly, or after a refresh).
// Only for UX (route guards, header): the server checks every request anyway.
export const hasSession = () => {
  const payload = decodeToken(getStoredUser()?.token || "");
  if (!payload || payload.type !== "access") return false;
  return payload.exp * 1000 + REFRESH_WINDOW_MS > Date.now();
};

// Drop a stored login that can no longer work (e.g. a token from before the
// access/refresh split, which the server rejects) so the app shows the user as
// logged out instead of failing on every request.
if (getStoredUser() && !hasSession()) clearSession();

const api = axios.create({
  baseURL: base_url,
  withCredentials: true,
  headers: { Accept: "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getStoredUser()?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Requests where a 401 means "wrong credentials", not "token expired".
const NO_REFRESH = ["user/login", "user/admin-login", "user/register", "user/refresh"];

// If several requests fail at once they all wait for the same refresh call
// instead of each starting one (the second would use an already-rotated cookie).
let refreshPromise = null;
const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = api
      .get("user/refresh")
      .then((res) => res.data.accessToken)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall = NO_REFRESH.some((path) => original?.url?.includes(path));
    if (
      error.response?.status !== 401 ||
      !original ||
      original._retried ||
      isAuthCall ||
      !getStoredUser()?.token
    ) {
      return Promise.reject(error);
    }
    // The access token expired: get a new one with the refresh cookie and
    // repeat the request once.
    original._retried = true;
    try {
      const token = await refreshAccessToken();
      saveToken(token);
      original.headers.Authorization = `Bearer ${token}`;
      return api(original);
    } catch {
      // Refresh token expired or revoked: the session is over.
      clearSession();
      window.location.assign(LOGIN_PATH);
      return Promise.reject(error);
    }
  }
);

// Ends the session on the server too (deletes the stored refresh token and
// clears the cookie), not only in this browser. Before, logout just cleared
// localStorage, so the refresh cookie kept working for 3 days.
export const logout = async () => {
  try {
    await api.get("user/logout");
  } catch {
    // Already logged out on the server, or offline: still log out here.
  }
  clearSession();
};

export default api;
