"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { User } from "@/lib/types";
import {
  establishSession,
  login as apiLogin,
  logout as apiLogout,
  apiUrl,
  getAccessToken,
  api,
} from "@/lib/api";
type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  unreadNotificationCount: number;
  refreshUnreadNotificationCount: () => Promise<void>;
  decrementUnreadNotificationCount: () => void;
  clearUnreadNotificationCount: () => void;
};
const AuthContext = createContext<AuthContextValue | null>(null);
export function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [notificationSessionUserId, setNotificationSessionUserId] = useState<string | null>(null);
  const unreadRequestVersion = useRef(0);
  const refreshUnreadNotificationCount = useCallback(async () => {
    if (!user?.id) {
      setUnreadNotificationCount(0);
      return;
    }
    const requestVersion = ++unreadRequestVersion.current;
    const userId = user.id;
    try {
      const result = await api<{ unread_count: number }>("/notifications?limit=1");
      if (requestVersion === unreadRequestVersion.current && userId === user.id) {
        setUnreadNotificationCount(Math.max(0, Number(result.unread_count) || 0));
      }
    } catch {
      // Keep the last known count during temporary API outages.
    }
  }, [user?.id]);

  const decrementUnreadNotificationCount = useCallback(() => {
    setUnreadNotificationCount((count) => Math.max(0, count - 1));
  }, []);
  const clearUnreadNotificationCount = useCallback(() => {
    setUnreadNotificationCount(0);
  }, []);

  const refreshUser = useCallback(async () => {
    const u = await establishSession();
    setUser(u);
  }, []);
  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);
  const signIn = useCallback(async (email: string, password: string) => {
    const u = await apiLogin(email, password);
    setUser(u);
    return u;
  }, []);
  useEffect(() => {
    if (!user?.id) {
      setNotificationSessionUserId(null);
      setUnreadNotificationCount(0);
      unreadRequestVersion.current += 1;
      return;
    }
    if (notificationSessionUserId !== user.id) {
      setNotificationSessionUserId(user.id);
      setUnreadNotificationCount(0);
    }
    void refreshUnreadNotificationCount();
  }, [user?.id, notificationSessionUserId, refreshUnreadNotificationCount]);

  useEffect(() => {
    if (!user) return;
    const endpoint = new URL(apiUrl("/notifications/ws"));
    endpoint.protocol = endpoint.protocol === "https:" ? "wss:" : "ws:";
    let stopped = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectDelay = 1000;
    const connect = () => {
      if (stopped) return;
      const currentToken = getAccessToken();
      if (!currentToken) {
        reconnectTimer = setTimeout(connect, reconnectDelay);
        reconnectDelay = Math.min(reconnectDelay * 2, 30000);
        return;
      }
      const target = new URL(endpoint.toString());
      target.searchParams.set("token", currentToken);
      socket = new WebSocket(target.toString());
      socket.onopen = () => {
        reconnectDelay = 1000;
        // Reconcile missed events after every connection/reconnection.
        void refreshUnreadNotificationCount();
        window.dispatchEvent(new CustomEvent("tutova:notifications-reconcile"));
      };
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as {
            type?: string;
            unread_count?: number;
            notification?: { id?: string };
          };
          if (typeof payload.unread_count === "number") {
            setUnreadNotificationCount(Math.max(0, payload.unread_count));
          }
          if (payload.type === "notification") {
            // Fetch the authoritative aggregate; do not increment locally because
            // reconnect/poll overlap can legitimately replay an event.
            void refreshUnreadNotificationCount();
            window.dispatchEvent(new CustomEvent("tutova:notification", {
              detail: payload.notification ?? null,
            }));
          }
        } catch { /* Ignore malformed stream messages. */ }
      };
      socket.onclose = () => {
        if (stopped) return;
        reconnectTimer = setTimeout(connect, reconnectDelay);
        reconnectDelay = Math.min(reconnectDelay * 2, 30000);
      };
      socket.onerror = () => socket?.close();
    };
    connect();
    return () => {
      stopped = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [user?.id, refreshUnreadNotificationCount]);
  const signOut = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      setUser(null);
      setUnreadNotificationCount(0);
      setNotificationSessionUserId(null);
      unreadRequestVersion.current += 1;
      if (typeof window !== "undefined") {
        window.history.replaceState({}, document.title, window.location.pathname);
        window.location.replace("/");
      }
    }
  }, []);
  const value = useMemo(
    () => ({ user, loading, signIn, signOut, refreshUser, unreadNotificationCount, refreshUnreadNotificationCount, decrementUnreadNotificationCount, clearUnreadNotificationCount }),
    [user, loading, signIn, signOut, refreshUser, unreadNotificationCount, refreshUnreadNotificationCount, decrementUnreadNotificationCount, clearUnreadNotificationCount],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within Providers");
  return value;
}
