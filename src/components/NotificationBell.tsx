import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Gift,
  LifeBuoy,
  MessageSquare,
  Package,
  PackageCheck,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useRealtime } from '../context/RealtimeContext';
import type { AppNotification, NotificationType } from '../types';

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(iso));
}

function getNotifIcon(type: NotificationType) {
  switch (type) {
    case 'order_status':
      return ShoppingBag;
    case 'product_approval':
      return PackageCheck;
    case 'product_update':
      return Package;
    case 'reward':
      return Gift;
    case 'seller_application':
      return Store;
    case 'message':
      return MessageSquare;
    case 'support':
      return LifeBuoy;
    default:
      return Bell;
  }
}

export function NotificationBell() {
  const { user } = useApp();
  const {
    notifications,
    unreadNotifications,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useRealtime();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    void refreshNotifications();
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open, refreshNotifications]);

  if (!user) return null;

  const handleOpenItem = async (notif: AppNotification) => {
    if (!notif.read) {
      await markNotificationRead(notif.id);
    }
    setOpen(false);
    if (notif.link && notif.link.startsWith('/') && !notif.link.startsWith('//')) {
      navigate(notif.link);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadNotifications} unread)`}
        className="relative p-2 rounded-full text-[#0F172A] hover:text-[#5B21F6] hover:bg-[#5B21F6]/8 transition-colors"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadNotifications > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {unreadNotifications > 9 ? '9+' : unreadNotifications}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 mt-2 sm:absolute sm:left-auto sm:right-0 sm:w-[380px] bg-white border border-[#E3E6F2] rounded-2xl shadow-xl overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-[#E3E6F2] flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0A0D14]">Notifications</h3>
              <p className="text-[11px] text-[#646D85]">
                {unreadNotifications > 0 ? `${unreadNotifications} unread` : 'All caught up'}
              </p>
            </div>
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B21F6] hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-[#F1F2FA]">
            {notifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="w-6 h-6 text-[#94A3B8] mx-auto mb-2" />
                <p className="text-sm font-medium text-[#0A0D14]">No notifications yet</p>
                <p className="text-xs text-[#646D85] mt-1">
                  Order updates, approvals, messages, and support replies appear here in real time.
                </p>
              </div>
            ) : (
              notifications.map((n) => {
                const Icon = getNotifIcon(n.type);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => void handleOpenItem(n)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[#F8F9FD] transition-colors ${
                      n.read ? 'bg-white' : 'bg-[#F5F3FF]/65'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center mt-0.5 ${
                        n.read ? 'bg-[#F1F5F9] text-[#64748B]' : 'bg-[#EEF0FF] text-[#5B21F6]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs ${n.read ? 'font-medium text-[#334155]' : 'font-bold text-[#0A0D14]'} line-clamp-1`}>
                          {n.title}
                        </p>
                        <span className="text-[10px] text-[#646D85] whitespace-nowrap shrink-0">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#646D85] mt-0.5 line-clamp-2 leading-relaxed">
                        {n.body}
                      </p>
                    </div>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-[#5B21F6] shrink-0 mt-2" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
