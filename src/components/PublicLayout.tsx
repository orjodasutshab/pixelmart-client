import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Box,
  CheckCheck,
  ChevronDown,
  Code2,
  GitCompareArrows,
  Github,
  Heart,
  Home,
  Info,
  LayoutDashboard,
  LayoutGrid,
  Linkedin,
  LogOut,
  Mail,
  Menu,
  Monitor,
  Palette,
  Search,
  ShoppingBag,
  Store,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useRealtime } from '../context/RealtimeContext';
import { apiRequest, getDashboardPath, safeExternalHref } from '../lib/api';
import type { Category } from '../types';
import { AiFinderDrawer } from './AiFinderDrawer';
import { BrandMark, XSocialIcon } from './BrandMark';
import { CartDrawer } from './CartDrawer';
import { NotificationBell } from './NotificationBell';

export function PublicLayout() {
  const { user, logout, cartCount, setCartOpen, compareIds, clearCompare } = useApp();
  const {
    notifications,
    unreadNotifications,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useRealtime();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCatSheetOpen, setMobileCatSheetOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const [mobileNotifExpanded, setMobileNotifExpanded] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [liveCategories, setLiveCategories] = useState<Category[]>([]);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileProfileRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isSellerLanding =
    location.pathname === '/become-a-seller' ||
    location.pathname === '/sell-on-pixelmart';
  const isAuthPage =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/seller-join';

  const safeUserPhoto =
    user?.photo && ((user.photo.startsWith('/') && !user.photo.startsWith('//')) || safeExternalHref(user.photo))
      ? user.photo
      : '';

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photo]);

  useEffect(() => {
    setProfileMenuOpen(false);
    setMobileProfileOpen(false);
    setMobileNotifExpanded(false);
    setMobileOpen(false);
    setMobileCatSheetOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!mobileProfileOpen) return;
    if (user) void refreshNotifications();
    const onOutside = (e: MouseEvent) => {
      if (mobileProfileRef.current && !mobileProfileRef.current.contains(e.target as Node)) {
        setMobileProfileOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileProfileOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [mobileProfileOpen, user, refreshNotifications]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileCatSheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileCatSheetOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => {
        if (Array.isArray(res.categories)) setLiveCategories(res.categories);
      })
      .catch(() => {});
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [mobileCatSheetOpen]);

  const mobileProfileBadgeCount = user ? unreadNotifications : 0;

  const fallbackMobileCategories = [
    { label: 'UI Kits', category: 'cat_ui_kits', icon: LayoutGrid, color: 'text-[#7C3AED]', bg: 'bg-[#F5F3FF]' },
    { label: 'Website Templates', category: 'cat_web_templates', icon: Monitor, color: 'text-[#9333EA]', bg: 'bg-[#FAF5FF]' },
    { label: 'Source Code', category: 'cat_source_code', icon: Code2, color: 'text-[#2563EB]', bg: 'bg-[#EFF6FF]' },
    { label: 'Graphics & Icons', category: 'cat_graphics', icon: Palette, color: 'text-[#6D28D9]', bg: 'bg-[#F5F3FF]' },
    { label: 'Presentations', category: 'cat_presentations', icon: Box, color: 'text-[#4F46E5]', bg: 'bg-[#EEF2FF]' },
    { label: 'E-Books & Guides', category: 'cat_ebooks', icon: BookOpen, color: 'text-[#0284C7]', bg: 'bg-[#F0F9FF]' },
  ];

  const mobileQuickCategories =
    liveCategories.filter((c) => c.active).length > 0
      ? liveCategories
          .filter((c) => c.active)
          .map((cat) => {
            const preset = fallbackMobileCategories.find((f) => f.category === cat.id);
            return {
              label: cat.name,
              category: cat.id,
              icon: preset?.icon || LayoutGrid,
              color: preset?.color || 'text-[#5B21F6]',
              bg: preset?.bg || 'bg-[#F5F3FF]',
            };
          })
      : fallbackMobileCategories;

  const handleLogout = async () => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
    setMobileProfileOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 xl:gap-2 text-[13px] xl:text-sm font-semibold whitespace-nowrap shrink-0 transition-all px-2.5 xl:px-4 py-2 rounded-full ${
      isActive
        ? 'pm-gradient-bg text-white pm-btn-glow'
        : 'text-[#0F172A] hover:text-[#5B21F6] hover:bg-[#5B21F6]/6'
    }`;

  return (
    <div className="relative min-h-screen flex flex-col text-[#0A0D14]">
      {/* Fixed viewport-sized seamless ambient canvas with subtle breathing corner glows */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden pm-ambient-canvas" aria-hidden="true">
        <div className="absolute -top-[14%] -left-[10%] w-[52vw] max-w-[700px] h-[52vw] max-h-[700px] rounded-full pm-wave-glow-left" />
        <div className="absolute -top-[12%] -right-[10%] w-[52vw] max-w-[700px] h-[52vw] max-h-[700px] rounded-full pm-wave-glow-right" />
      </div>

      {/* Floating pill navigation bar */}
      <header
        ref={mobileMenuRef}
        className="fixed top-0 inset-x-0 z-40 px-4 sm:px-6 lg:px-8 pt-3.5 pb-2 pointer-events-none"
      >
        <div className="max-w-7xl mx-auto pm-glass-nav rounded-[20px] lg:rounded-full h-[58px] sm:h-[60px] px-3.5 sm:px-6 lg:px-4 xl:px-6 flex items-center justify-between gap-2 sm:gap-4 lg:gap-2 xl:gap-4 pointer-events-auto">
          {/* Zone 1: Brand */}
          <BrandMark />

          {/* Zone 2: Primary navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Home</span>
            </NavLink>
            <NavLink to="/explore" className={navLinkClass}>
              <Box className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Explore Products</span>
            </NavLink>
            <NavLink
              to="/become-a-seller"
              className={({ isActive }) =>
                navLinkClass({
                  isActive: isActive || location.pathname === '/sell-on-pixelmart',
                })
              }
            >
              <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sell on PixelMart</span>
            </NavLink>
            {user ? (
              <NavLink to={getDashboardPath(user.role)} className={navLinkClass}>
                <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Dashboard</span>
              </NavLink>
            ) : (
              <NavLink to="/about" className={navLinkClass}>
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>About</span>
              </NavLink>
            )}
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2 sm:gap-4 lg:gap-2.5 xl:gap-4 shrink-0">
            <div className="hidden lg:flex items-center gap-2.5 xl:gap-4 shrink-0">
              <NotificationBell />
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Open shopping bag with ${cartCount} items`}
                className="inline-flex items-center gap-1.5 text-[13px] xl:text-sm font-semibold text-[#0F172A] hover:text-[#5B21F6] transition-colors whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-[18px] h-[18px]" />
                <span className="font-mono text-xs tabular-nums">({cartCount})</span>
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-2.5 xl:gap-3.5 shrink-0 pl-2.5 xl:pl-3.5 border-l border-[#CBD5E1]">
              {user ? (
                <div ref={profileMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((v) => !v)}
                    aria-label="Open profile menu"
                    aria-expanded={profileMenuOpen}
                    aria-haspopup="menu"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all overflow-hidden ${
                      profileMenuOpen
                        ? 'pm-gradient-bg text-white ring-[3px] ring-[#5B21F6]/25 shadow-md'
                        : 'pm-gradient-bg text-white pm-btn-glow hover:scale-[1.04]'
                    }`}
                  >
                    {safeUserPhoto && !avatarFailed ? (
                      <img
                        src={safeUserPhoto}
                        alt={user.name}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-[18px] h-[18px]" aria-hidden="true" />
                    )}
                  </button>

                  {profileMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Account menu"
                      className="absolute right-0 mt-3 w-64 bg-white/95 backdrop-blur-xl border border-[#E3E6F2] rounded-2xl shadow-[0_18px_48px_-12px_rgba(30,27,75,0.22)] overflow-hidden z-50"
                    >
                      <div className="px-4 py-3.5 bg-gradient-to-br from-[#F7F4FF] via-[#F2F4FF] to-[#EBF2FF] border-b border-[#E6E9F5] flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full pm-gradient-bg text-white flex items-center justify-center shrink-0 overflow-hidden font-display text-sm font-bold shadow-sm">
                          {safeUserPhoto && !avatarFailed ? (
                            <img
                              src={safeUserPhoto}
                              alt={user.name}
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarFailed(true)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{user.name.trim().charAt(0).toUpperCase() || 'U'}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#0A0D14] truncate">{user.name}</p>
                          <p className="text-xs text-[#646D85] truncate">{user.email}</p>
                          <p className="text-[11px] font-semibold text-[#5B21F6] capitalize mt-0.5">
                            {user.role}
                          </p>
                        </div>
                      </div>

                      <div className="p-2 space-y-0.5">
                        <Link
                          to="/profile"
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-sm font-semibold text-[#0F172A] hover:text-[#5B21F6] hover:bg-[#F5F3FF] rounded-xl transition-colors"
                        >
                          <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Profile</span>
                        </Link>
                        <Link
                          to={getDashboardPath(user.role)}
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-sm font-semibold text-[#0F172A] hover:text-[#5B21F6] hover:bg-[#F5F3FF] rounded-xl transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Dashboard</span>
                        </Link>
                      </div>

                      <div className="p-2 border-t border-[#E6E9F5]">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white pm-gradient-bg pm-btn-glow rounded-full transition-transform hover:scale-[1.01]"
                        >
                          <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-[13px] xl:text-sm font-semibold text-[#0F172A] hover:text-[#5B21F6] transition-colors whitespace-nowrap shrink-0"
                  >
                    <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Login</span>
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 px-3.5 xl:px-5 py-2 text-[13px] xl:text-sm font-semibold text-white pm-gradient-bg pm-btn-glow rounded-full transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
                  >
                    <span>Register</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>

            <div className="flex lg:hidden items-center gap-2 shrink-0">
              <div ref={mobileProfileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setMobileCatSheetOpen(false);
                    setMobileProfileOpen((v) => !v);
                  }}
                  aria-label={
                    user
                      ? `Open profile menu (${unreadNotifications} unread notifications)`
                      : 'Open profile menu'
                  }
                  aria-expanded={mobileProfileOpen}
                  aria-haspopup="menu"
                  className={`relative w-9 h-9 flex items-center justify-center rounded-xl border transition-all ${
                    mobileProfileOpen
                      ? 'pm-gradient-bg text-white border-transparent shadow-md'
                      : 'text-[#0F172A] bg-white border-[#E6E9F5] shadow-[0_2px_8px_-4px_rgba(30,27,75,0.14)] hover:text-[#5B21F6]'
                  }`}
                >
                  {safeUserPhoto && !avatarFailed ? (
                    <img
                      src={safeUserPhoto}
                      alt={user?.name || 'User'}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <User className="w-[18px] h-[18px]" aria-hidden="true" />
                  )}
                  {mobileProfileBadgeCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
                      {mobileProfileBadgeCount > 9 ? '9+' : mobileProfileBadgeCount}
                    </span>
                  )}
                </button>

                {mobileProfileOpen && (
                  <div
                    role="menu"
                    aria-label="Account menu"
                    className="fixed right-4 top-[74px] w-[min(310px,calc(100vw-2rem))] max-h-[calc(100dvh-96px)] overflow-y-auto bg-white/95 backdrop-blur-xl border border-[#E3E6F2] rounded-2xl shadow-[0_18px_48px_-12px_rgba(30,27,75,0.28)] z-50"
                  >
                    {user ? (
                      <div className="px-4 py-3 bg-gradient-to-br from-[#F7F4FF] via-[#F2F4FF] to-[#EBF2FF] border-b border-[#E6E9F5] flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full pm-gradient-bg text-white flex items-center justify-center shrink-0 overflow-hidden font-display text-sm font-bold shadow-sm">
                          {safeUserPhoto && !avatarFailed ? (
                            <img
                              src={safeUserPhoto}
                              alt={user.name}
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarFailed(true)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{user.name.trim().charAt(0).toUpperCase() || 'U'}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#0A0D14] truncate">{user.name}</p>
                          <p className="text-xs text-[#646D85] truncate">{user.email}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="px-4 py-3 bg-gradient-to-br from-[#F7F4FF] via-[#F2F4FF] to-[#EBF2FF] border-b border-[#E6E9F5]">
                        <p className="text-sm font-bold text-[#0A0D14]">Your Account</p>
                        <p className="text-xs text-[#646D85]">Sign in to access orders &amp; alerts</p>
                      </div>
                    )}

                    {user && (
                      <div className="p-2 space-y-0.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMobileNotifExpanded((v) => !v);
                            void refreshNotifications();
                          }}
                            aria-expanded={mobileNotifExpanded}
                            className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-semibold text-[#0F172A] hover:text-[#5B21F6] hover:bg-[#F5F3FF] rounded-xl transition-colors"
                          >
                            <span className="flex items-center gap-2.5">
                              <Bell className="w-4 h-4 text-[#5B21F6] shrink-0" aria-hidden="true" />
                              <span>Notifications</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              {unreadNotifications > 0 && (
                                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                                </span>
                              )}
                              <ChevronDown
                                className={`w-4 h-4 text-[#646D85] transition-transform ${
                                  mobileNotifExpanded ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </span>
                          </button>

                          {mobileNotifExpanded && (
                            <div className="mx-1 mb-1 rounded-xl border border-[#E6E9F5] bg-[#FAF9FF] overflow-hidden">
                              {unreadNotifications > 0 && (
                                <div className="px-3 py-1.5 border-b border-[#E6E9F5] flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => void markAllNotificationsRead()}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B21F6]"
                                  >
                                    <CheckCheck className="w-3.5 h-3.5" />
                                    Mark all read
                                  </button>
                                </div>
                              )}
                              <div className="max-h-[210px] overflow-y-auto divide-y divide-[#EEF0FA]">
                                {notifications.length === 0 ? (
                                  <p className="px-3 py-4 text-center text-xs text-[#646D85]">
                                    No notifications yet
                                  </p>
                                ) : (
                                  notifications.slice(0, 6).map((n) => (
                                    <button
                                      key={n.id}
                                      type="button"
                                      onClick={async () => {
                                        if (!n.read) await markNotificationRead(n.id);
                                        setMobileProfileOpen(false);
                                        if (n.link && n.link.startsWith('/') && !n.link.startsWith('//')) navigate(n.link);
                                      }}
                                      className={`w-full text-left px-3 py-2.5 flex items-start gap-2 transition-colors ${
                                        n.read ? 'bg-white' : 'bg-[#F3EFFF]/75'
                                      }`}
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-[#0A0D14] line-clamp-1">
                                          {n.title}
                                        </p>
                                        <p className="text-[11px] text-[#646D85] line-clamp-2 mt-0.5">
                                          {n.body}
                                        </p>
                                      </div>
                                      {!n.read && (
                                        <span className="w-2 h-2 rounded-full bg-[#5B21F6] shrink-0 mt-1.5" />
                                      )}
                                    </button>
                                  ))
                                )}
                              </div>
                            </div>
                          )}

                          <Link
                            to="/profile"
                            role="menuitem"
                            onClick={() => setMobileProfileOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-semibold text-[#0F172A] hover:text-[#5B21F6] hover:bg-[#F5F3FF] rounded-xl transition-colors"
                          >
                            <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Profile</span>
                          </Link>
                          <Link
                            to={getDashboardPath(user.role)}
                            role="menuitem"
                            onClick={() => setMobileProfileOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-semibold text-[#0F172A] hover:text-[#5B21F6] hover:bg-[#F5F3FF] rounded-xl transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Dashboard</span>
                          </Link>
                      </div>
                    )}

                    <div className="p-2 border-t border-[#E6E9F5]">
                      {user ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white pm-gradient-bg pm-btn-glow rounded-full"
                        >
                          <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Logout</span>
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            to="/login"
                            onClick={() => setMobileProfileOpen(false)}
                            className="py-2 px-3 text-xs font-semibold text-[#0F172A] bg-white border border-[#C9CFE5] rounded-full text-center"
                          >
                            Login
                          </Link>
                          <Link
                            to="/register"
                            onClick={() => setMobileProfileOpen(false)}
                            className="py-2 px-3 text-xs font-semibold text-white pm-gradient-bg pm-btn-glow rounded-full text-center"
                          >
                            Register
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileProfileOpen(false);
                  setMobileOpen((prev) => !prev);
                }}
                aria-label={
                  mobileOpen
                    ? 'Close menu'
                    : cartCount > 0
                      ? `Open menu (${cartCount} items in bag)`
                      : 'Open menu'
                }
                aria-expanded={mobileOpen}
                className="relative w-9 h-9 flex items-center justify-center text-[#0A0D14] bg-white border border-[#E6E9F5] shadow-[0_2px_8px_-4px_rgba(30,27,75,0.14)] hover:bg-[#F8FAFC] rounded-xl transition-colors"
              >
                {mobileOpen ? <X className="w-[17px] h-[17px]" /> : <Menu className="w-[17px] h-[17px]" />}
                {cartCount > 0 && !mobileOpen && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
                    {cartCount > 9 ? '9+' : cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="lg:hidden max-w-7xl mx-auto mt-2 pm-glass-nav rounded-2xl p-4 space-y-1 pointer-events-auto">
            {[
              { to: '/', label: 'Home' },
              { to: '/explore', label: 'Explore Products' },
              { to: '/become-a-seller', label: 'Sell on PixelMart' },
              { to: '/about', label: 'About' },
              { to: '/contact', label: 'Contact' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#5B21F6]/8 hover:text-[#5B21F6] rounded-xl"
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setCartOpen(true);
              }}
              className="w-full flex items-center justify-between gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#5B21F6]/8 hover:text-[#5B21F6] rounded-xl transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#5B21F6] shrink-0" aria-hidden="true" />
                <span>Shopping Bag</span>
              </span>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-[#EEF0FF] text-[#5B21F6] tabular-nums">
                {cartCount}
              </span>
            </button>
            {user && (
              <div className="pt-3 mt-2 border-t border-[#E3E6F2] flex flex-col gap-2">
                <Link
                  to={getDashboardPath(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="block px-4 py-2.5 text-sm font-semibold text-[#5B21F6] bg-[#EEF0FF] rounded-xl"
                >
                  Dashboard ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white pm-gradient-bg rounded-full text-center"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      <main
        className={`relative z-10 flex-1 ${
          isHome || isSellerLanding ? '' : isAuthPage ? 'flex flex-col' : 'pt-[78px]'
        }`}
      >
        <Outlet />
      </main>

      {compareIds.length > 0 && (
        <div className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] sm:bottom-4 right-4 z-30 bg-[#0A0D14] text-white border border-[#6366F1]/50 pm-btn-glow rounded-full px-5 py-2.5 flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold whitespace-nowrap">
            <GitCompareArrows className="w-4 h-4 text-[#A78BFA]" />
            <span>Compare ({compareIds.length}/3)</span>
          </div>
          <Link
            to="/compare"
            className="text-xs font-semibold text-[#93C5FD] underline underline-offset-4 hover:text-white whitespace-nowrap"
          >
            View Table
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear comparison"
            className="text-white/70 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!isAuthPage && (
      <footer
        className="relative z-10 bg-white/95 border-t border-[#E3E6F2] text-[#434B61] pb-[calc(72px+env(safe-area-inset-bottom))] sm:pb-0"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 space-y-4">
            <BrandMark />
            <p className="text-sm text-[#434B61] leading-relaxed max-w-xs">
              A curated multi-vendor marketplace for independent designers and engineers selling production-ready digital assets with secure private delivery.
            </p>
            <div className="flex items-center gap-4 pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PixelMart on X"
                className="text-[#434B61] hover:text-[#5B21F6] transition-colors"
              >
                <XSocialIcon className="w-4 h-4" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PixelMart on GitHub"
                className="text-[#434B61] hover:text-[#5B21F6] transition-colors"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PixelMart on LinkedIn"
                className="text-[#434B61] hover:text-[#5B21F6] transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A0D14]">Marketplace</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/explore" className="hover:text-[#5B21F6]">Explore Products</Link></li>
              <li><Link to="/explore?sort=popular" className="hover:text-[#5B21F6]">Best Selling</Link></li>
              <li><Link to="/explore?sort=recent" className="hover:text-[#5B21F6]">Recently Added</Link></li>
              <li><Link to="/compare" className="hover:text-[#5B21F6]">Compare Assets</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A0D14]">Company</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/become-a-seller" className="hover:text-[#5B21F6]">Sell on PixelMart</Link></li>
              <li><Link to="/about" className="hover:text-[#5B21F6]">About PixelMart</Link></li>
              <li><Link to="/contact" className="hover:text-[#5B21F6]">Contact Support</Link></li>
              <li><Link to="/privacy" className="hover:text-[#5B21F6]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#5B21F6]">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0A0D14]">Contact</h3>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#5B21F6] shrink-0" />
                <span>support@pixelmart.io</span>
              </li>
              <li className="text-[#646D85]">Mon–Fri · 09:00–18:00 UTC</li>
              <li className="text-[#646D85]">90% creator payout · 10% platform fee</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#E3E6F2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#646D85]">
            <p>&copy; {new Date().getFullYear()} PixelMart. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <Link to="/privacy" className="hover:text-[#5B21F6]">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-[#5B21F6]">Terms &amp; Conditions</Link>
            </div>
          </div>
        </div>
      </footer>
      )}

      {/* Mobile-only frosted Categories Quick Sheet opened from center bottom nav button */}
      {!isAuthPage && mobileCatSheetOpen && (
        <div
          className="sm:hidden fixed inset-0 z-40"
          role="dialog"
          aria-modal="true"
          aria-label="Browse categories"
        >
          <div
            className="fixed inset-0 bg-[#1E1B4B]/28 backdrop-blur-sm"
            onClick={() => setMobileCatSheetOpen(false)}
          />
          <div className="fixed inset-x-3 bottom-[76px] z-10 rounded-3xl bg-gradient-to-br from-[#F7F4FF]/95 via-white/92 to-[#E5EEFF]/95 backdrop-blur-2xl border border-white/85 shadow-[0_20px_50px_-14px_rgba(67,56,202,0.34)] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] flex items-center justify-center text-white shadow-sm">
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-[15px] font-bold text-[#0A0D14]">
                  Browse Categories
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileCatSheetOpen(false)}
                aria-label="Close categories"
                className="w-7 h-7 rounded-full bg-white/80 border border-white flex items-center justify-center text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {mobileQuickCategories.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={`bnav-${item.category}`}
                    to={`/explore?category=${encodeURIComponent(item.category)}`}
                    onClick={() => setMobileCatSheetOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-white/80 border border-white/95 shadow-[0_4px_14px_-8px_rgba(67,56,202,0.18)] active:scale-[0.98] transition-transform"
                  >
                    <span className={`w-8 h-8 rounded-xl ${item.bg} flex items-center justify-center shrink-0`}>
                      <Icon className={`w-4 h-4 ${item.color}`} aria-hidden="true" />
                    </span>
                    <span className="text-[12px] font-semibold text-[#0F172A] leading-tight">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
            <Link
              to="/explore"
              onClick={() => setMobileCatSheetOpen(false)}
              className="mt-3 w-full h-10 rounded-full bg-gradient-to-r from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(91,33,246,0.48)] active:scale-[0.98] transition-transform"
            >
              <span>Explore All Products</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Fixed mobile bottom navigation bar with highlighted center Categories button */}
      {!isAuthPage && (
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-[#E6E9F5] shadow-[0_-8px_28px_-12px_rgba(30,27,75,0.14)] pb-[env(safe-area-inset-bottom)]"
        >
        <div className="grid grid-cols-5 h-[62px] items-center px-1">
          <NavLink
            to="/"
            end
            onClick={() => setMobileCatSheetOpen(false)}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10.5px] font-semibold transition-colors ${
                isActive && !mobileCatSheetOpen ? 'text-[#4F46E5]' : 'text-[#64748B]'
              }`
            }
          >
            <Home className="w-[20px] h-[20px]" aria-hidden="true" />
            <span>Home</span>
          </NavLink>
          <button
            type="button"
            onClick={() => {
              setMobileCatSheetOpen(false);
              if (isHome) {
                const input = document.querySelector<HTMLInputElement>('#mobile-hero-search input');
                if (input) {
                  input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  setTimeout(() => input.focus(), 200);
                  return;
                }
              }
              navigate('/explore');
            }}
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10.5px] font-semibold text-[#64748B] active:text-[#4F46E5] transition-colors"
          >
            <Search className="w-[20px] h-[20px]" aria-hidden="true" />
            <span>Search</span>
          </button>

          {/* Raised & Highlighted Center Categories Button */}
          <button
            type="button"
            onClick={() => setMobileCatSheetOpen((prev) => !prev)}
            aria-expanded={mobileCatSheetOpen}
            aria-label="Browse categories"
            className="relative flex flex-col items-center justify-end pb-1.5 h-full group"
          >
            <span
              className={`-mt-6 w-12 h-12 rounded-full bg-gradient-to-br from-[#9333EA] via-[#5B21F6] to-[#2563EB] text-white flex items-center justify-center ring-[4px] ring-white shadow-[0_10px_26px_-6px_rgba(91,33,246,0.62)] transition-transform duration-200 ${
                mobileCatSheetOpen ? 'scale-105 rotate-90' : 'group-active:scale-95'
              }`}
            >
              {mobileCatSheetOpen ? (
                <X className="w-[21px] h-[21px]" aria-hidden="true" />
              ) : (
                <LayoutGrid className="w-[21px] h-[21px]" aria-hidden="true" />
              )}
            </span>
            <span className="mt-1 text-[10.5px] font-bold tracking-tight pm-gradient-text leading-none">
              Categories
            </span>
          </button>

          <Link
            to={
              user
                ? user.role === 'buyer'
                  ? '/dashboard/buyer/wishlist'
                  : getDashboardPath(user.role)
                : '/login'
            }
            onClick={() => setMobileCatSheetOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10.5px] font-semibold transition-colors ${
              location.pathname.includes('wishlist') ? 'text-[#4F46E5]' : 'text-[#64748B]'
            }`}
          >
            <Heart className="w-[20px] h-[20px]" aria-hidden="true" />
            <span>Saved</span>
          </Link>
          <Link
            to={user ? getDashboardPath(user.role) : '/login'}
            onClick={() => setMobileCatSheetOpen(false)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10.5px] font-semibold transition-colors ${
              location.pathname.startsWith('/dashboard') || location.pathname === '/profile'
                ? 'text-[#4F46E5]'
                : 'text-[#64748B]'
            }`}
          >
            <User className="w-[20px] h-[20px]" aria-hidden="true" />
            <span>Profile</span>
          </Link>
        </div>
        </nav>
      )}

      <CartDrawer />
      <AiFinderDrawer />
    </div>
  );
}
