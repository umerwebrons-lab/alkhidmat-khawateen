import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, post } from "./api.js";

// status: "loading" | "ready" (API answered) | "offline" (no API on this host)
const fallback = {
  status: "offline",
  user: null,
  config: { googleClientId: "", googleNonce: "", turnstileSiteKey: "", payments: false },
  setUser: () => {},
  refresh: async () => {},
  logout: async () => {},
};

const AuthContext = createContext(fallback);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [status, setStatus] = useState("loading");
  const [user, setUser] = useState(null);
  const [config, setConfig] = useState(fallback.config);

  const refresh = useCallback(async () => {
    try {
      const data = await api("auth/me.php");
      setUser(data.user);
      setConfig({ ...fallback.config, ...data.config });
      setStatus("ready");
      return data.user;
    } catch (e) {
      if (e.offline) setStatus("offline");
      else setStatus("ready");
      return null;
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await post("auth/logout.php");
    } finally {
      setUser(null);
      window.google?.accounts?.id?.disableAutoSelect?.();
      await refresh(); // a new session: new CSRF token and sign-in settings
    }
  }, [refresh]);

  const value = useMemo(
    () => ({ status, user, config, setUser, refresh, logout }),
    [status, user, config, refresh, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Loads a third-party script once (Turnstile, Google). Only called when the feature is configured. */
const scripts = {};
export function loadScript(src) {
  if (!scripts[src]) {
    scripts[src] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.defer = true;
      s.onload = resolve;
      s.onerror = () => {
        delete scripts[src];
        reject(new Error(`Could not load ${src}`));
      };
      document.head.appendChild(s);
    });
  }
  return scripts[src];
}
