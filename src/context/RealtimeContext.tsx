import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, getMemoryToken, getWsUrl } from '../services/api';
import type { AppNotification } from '../types';
import { useApp } from './AppContext';

export interface RealtimeEventPayload {
  event: string;
  data: Record<string, unknown>;
  ts: string;
}

type EventListener = (payload: RealtimeEventPayload) => void;

interface RealtimeContextValue {
  connected: boolean;
  onlineUserIds: Set<string>;
  isOnline: (userId: string) => boolean;
  unreadMessages: number;
  unreadNotifications: number;
  unreadSupport: number;
  emailConfigured: boolean;
  notifications: AppNotification[];
  refreshSummary: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  subscribe: (listener: EventListener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useApp();
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadSupport, setUnreadSupport] = useState(0);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const listenersRef = useRef<Set<EventListener>>(new Set());
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const attemptRef = useRef(0);
  const notificationsRef = useRef<AppNotification[]>([]);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const subscribe = useCallback((listener: EventListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const refreshSummary = useCallback(async () => {
    if (!user) {
      setUnreadMessages(0);
      setUnreadNotifications(0);
      setUnreadSupport(0);
      return;
    }
    try {
      const res = await apiRequest<{
        unreadMessages: number;
        unreadNotifications: number;
        unreadSupport: number;
        emailConfigured: boolean;
      }>('/api/communication/summary');
      setUnreadMessages(res.unreadMessages);
      setUnreadNotifications(res.unreadNotifications);
      setUnreadSupport(res.unreadSupport);
      setEmailConfigured(Boolean(res.emailConfigured));
    } catch {
      // ignore transient errors
    }
  }, [user]);

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await apiRequest<{
        notifications: AppNotification[];
        unreadCount: number;
        emailConfigured: boolean;
      }>('/api/notifications?limit=40');
      const next = res.notifications || [];
      notificationsRef.current = next;
      setNotifications(next);
      setUnreadNotifications(res.unreadCount || 0);
      setEmailConfigured(Boolean(res.emailConfigured));
    } catch {
      // ignore
    }
  }, [user]);

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
      const existing = notificationsRef.current.find((n) => n.id === id);
      const wasUnread = Boolean(existing && !existing.read);
      if (existing && !existing.read) {
        notificationsRef.current = notificationsRef.current.map((n) =>
          n.id === id ? { ...n, read: true } : n
        );
        setNotifications(notificationsRef.current);
      }
      if (wasUnread) {
        setUnreadNotifications((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // ignore
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      notificationsRef.current = notificationsRef.current.map((n) => ({ ...n, read: true }));
      setNotifications(notificationsRef.current);
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  }, []);

  // Load initial summary + notifications when user signs in/out
  useEffect(() => {
    if (!user) {
      notificationsRef.current = [];
      setConnected(false);
      setOnlineUserIds(new Set());
      setUnreadMessages(0);
      setUnreadNotifications(0);
      setUnreadSupport(0);
      setNotifications([]);
      return;
    }
    void refreshSummary();
    void refreshNotifications();
  }, [user?.id, refreshSummary, refreshNotifications]);

  // Real authenticated WebSocket connection with auto-reconnect and state sync on reconnect
  useEffect(() => {
    if (!user) return;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const wsUrl = getWsUrl(getMemoryToken());

      let ws: WebSocket;
      try {
        ws = new WebSocket(wsUrl);
      } catch {
        scheduleReconnect();
        return;
      }
      wsRef.current = ws;

      ws.onopen = () => {
        attemptRef.current = 0;
        setConnected(true);
        void refreshSummary();
        void refreshNotifications();
      };

      ws.onmessage = (event) => {
        let payload: RealtimeEventPayload;
        try {
          payload = JSON.parse(event.data as string) as RealtimeEventPayload;
        } catch {
          return;
        }
        if (!payload?.event) return;

        if (payload.event === 'connected') {
          const ids = Array.isArray(payload.data?.onlineUserIds)
            ? (payload.data.onlineUserIds as string[])
            : [];
          setOnlineUserIds(new Set(ids));
        } else if (payload.event === 'presence:update') {
          const uid = payload.data?.userId;
          const online = Boolean(payload.data?.online);
          if (typeof uid === 'string') {
            setOnlineUserIds((prev) => {
              const next = new Set(prev);
              if (online) next.add(uid);
              else next.delete(uid);
              return next;
            });
          }
        } else if (payload.event === 'notification:new') {
          const n = payload.data?.notification as AppNotification | undefined;
          if (n?.id) {
            const exists = notificationsRef.current.some((x) => x.id === n.id);
            if (!exists) {
              notificationsRef.current = [n, ...notificationsRef.current].slice(0, 50);
              setNotifications(notificationsRef.current);
              if (!n.read) {
                setUnreadNotifications((prev) => prev + 1);
              }
            }
          }
        } else if (payload.event === 'notification:read') {
          const id = payload.data?.id;
          if (typeof id === 'string') {
            const existing = notificationsRef.current.find((n) => n.id === id);
            const wasUnread = Boolean(existing && !existing.read);
            if (existing) {
              notificationsRef.current = notificationsRef.current.map((n) =>
                n.id === id ? { ...n, read: true } : n
              );
              setNotifications(notificationsRef.current);
              if (wasUnread) {
                setUnreadNotifications((prev) => Math.max(0, prev - 1));
              }
            } else {
              void refreshSummary();
            }
          }
        } else if (payload.event === 'notification:read_all') {
          notificationsRef.current = notificationsRef.current.map((n) => ({ ...n, read: true }));
          setNotifications(notificationsRef.current);
          setUnreadNotifications(0);
        } else if (
          payload.event === 'conversation:updated' ||
          payload.event === 'conversation:read' ||
          payload.event === 'support:created' ||
          payload.event === 'support:reply' ||
          payload.event === 'support:status'
        ) {
          void refreshSummary();
        }

        for (const fn of listenersRef.current) {
          try {
            fn(payload);
          } catch {
            // keep fan-out isolated
          }
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (wsRef.current === ws) wsRef.current = null;
        if (!disposed) scheduleReconnect();
      };

      ws.onerror = () => {
        // close event will trigger reconnect
      };
    };

    const scheduleReconnect = () => {
      if (disposed || reconnectTimerRef.current !== null) return;
      const delay = Math.min(15000, 1200 * Math.pow(1.6, attemptRef.current));
      attemptRef.current += 1;
      reconnectTimerRef.current = window.setTimeout(() => {
        reconnectTimerRef.current = null;
        connect();
      }, delay);
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [user?.id, refreshSummary, refreshNotifications]);

  const isOnline = useCallback((userId: string) => onlineUserIds.has(userId), [onlineUserIds]);

  const value = useMemo<RealtimeContextValue>(
    () => ({
      connected,
      onlineUserIds,
      isOnline,
      unreadMessages,
      unreadNotifications,
      unreadSupport,
      emailConfigured,
      notifications,
      refreshSummary,
      refreshNotifications,
      markNotificationRead,
      markAllNotificationsRead,
      subscribe,
    }),
    [
      connected,
      onlineUserIds,
      isOnline,
      unreadMessages,
      unreadNotifications,
      unreadSupport,
      emailConfigured,
      notifications,
      refreshSummary,
      refreshNotifications,
      markNotificationRead,
      markAllNotificationsRead,
      subscribe,
    ]
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime(): RealtimeContextValue {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error('useRealtime must be used inside RealtimeProvider');
  return ctx;
}
