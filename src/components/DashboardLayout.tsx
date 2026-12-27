import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  ClipboardList,
  CreditCard,
  DollarSign,
  Download,
  FileSpreadsheet,
  FolderPlus,
  FolderTree,
  Gift,
  GitCompareArrows,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  Link2,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Package,
  Receipt,
  ShoppingBag,
  Tag,
  TrendingUp,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useRealtime } from '../context/RealtimeContext';
import type { UserRole } from '../types';
import { BrandMark } from './BrandMark';
import { NotificationBell } from './NotificationBell';
import { UserAvatar } from './ProductArtwork';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  badgeKey?: 'messages' | 'support';
}

const ROLE_NAV: Record<UserRole, { heading: string; items: NavItem[] }> = {
  buyer: {
    heading: 'Buyer Workspace',
    items: [
      { to: '/dashboard/buyer', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/dashboard/buyer/purchases', label: 'My Purchases', icon: ShoppingBag },
      { to: '/dashboard/buyer/downloads', label: 'Download Library', icon: Download },
      { to: '/dashboard/buyer/reviews', label: 'My Reviews', icon: MessageSquare },
      { to: '/dashboard/buyer/wishlist', label: 'Wishlist', icon: Heart },
      { to: '/dashboard/buyer/rewards', label: 'Rewards & Referrals', icon: Gift },
      { to: '/dashboard/buyer/messages', label: 'Messages', icon: Mail, badgeKey: 'messages' },
      { to: '/dashboard/buyer/support', label: 'Support', icon: LifeBuoy, badgeKey: 'support' },
      { to: '/dashboard/buyer/profile', label: 'Profile', icon: User },
    ],
  },
  seller: {
    heading: 'Seller Studio',
    items: [
      { to: '/dashboard/seller', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/dashboard/seller/products', label: 'My Products', icon: Package, end: true },
      { to: '/dashboard/seller/products/add', label: 'Add Product', icon: FolderPlus },
      { to: '/dashboard/seller/sales', label: 'Sales', icon: TrendingUp },
      { to: '/dashboard/seller/earnings', label: 'Earnings', icon: DollarSign },
      { to: '/dashboard/seller/reports', label: 'Reports', icon: FileSpreadsheet },
      { to: '/dashboard/seller/reviews', label: 'Reviews', icon: MessageSquare },
      { to: '/dashboard/seller/messages', label: 'Messages', icon: Mail, badgeKey: 'messages' },
      { to: '/dashboard/seller/support', label: 'Support', icon: LifeBuoy, badgeKey: 'support' },
      { to: '/dashboard/seller/profile', label: 'Seller Profile', icon: User },
    ],
  },
  admin: {
    heading: 'Admin Console',
    items: [
      { to: '/dashboard/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/dashboard/admin/users', label: 'Users', icon: Users },
      { to: '/dashboard/admin/sellers', label: 'Seller Applications', icon: UserCheck },
      { to: '/dashboard/admin/products', label: 'Products', icon: Package },
      { to: '/dashboard/admin/orders', label: 'Orders', icon: Receipt },
      { to: '/dashboard/admin/payments', label: 'Payments', icon: CreditCard },
      { to: '/dashboard/admin/reviews', label: 'Reviews', icon: MessageSquare },
      { to: '/dashboard/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/dashboard/admin/coupons', label: 'Coupons', icon: Tag },
      { to: '/dashboard/admin/referrals', label: 'Referrals', icon: Link2 },
      { to: '/dashboard/admin/support', label: 'Support & Email', icon: LifeBuoy, badgeKey: 'support' },
      { to: '/dashboard/admin/activity', label: 'Activity Logs', icon: ClipboardList },
    ],
  },
};

export function DashboardLayout({ role }: { role: UserRole }) {
  const { user, logout, compareIds } = useApp();
  const { unreadMessages, unreadSupport } = useRealtime();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const config = ROLE_NAV[role];
  const activeItem =
    config.items.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || config.items[0];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleBack = () => {
    navigate('/');
  };

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [sidebarOpen]);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white">
      <div className="h-16 px-5 border-b border-[#E4E6EB] flex items-center justify-between">
        <BrandMark />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-[#4B5262] hover:text-[#111317]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 py-4 border-b border-[#E4E6EB]">
        <div className="flex items-center gap-3">
          <UserAvatar src={user?.photo} name={user?.name || 'User'} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="text-sm font-semibold text-[#111317] truncate">{user?.name}</p>
              {user?.role === 'seller' && user?.isVerifiedSeller && (
                <BadgeCheck
                  className="w-4 h-4 text-[#1D4ED8] shrink-0"
                  aria-label="Verified Seller"
                />
              )}
            </div>
            <p className="text-xs text-[#666E80] capitalize truncate">
              {user?.role === 'seller' && user?.isVerifiedSeller
                ? 'Verified seller'
                : `${user?.role} account`}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label={config.heading}>
        <p className="px-2.5 pb-2 text-xs font-medium text-[#666E80]">{config.heading}</p>
        {config.items.map((item) => {
          const Icon = item.icon;
          const badge =
            item.badgeKey === 'messages'
              ? unreadMessages
              : item.badgeKey === 'support'
                ? unreadSupport
                : 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#111317] text-white'
                    : 'text-[#4B5262] hover:bg-[#F2F3F5] hover:text-[#111317]'
                }`
              }
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {badge > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#5B21F6] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E4E6EB] space-y-1">
        {role === 'buyer' && (
          <Link
            to="/compare"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-between px-3 py-2 text-sm font-medium text-[#4B5262] hover:text-[#111317] hover:bg-[#F2F3F5] rounded-md"
          >
            <span className="inline-flex items-center gap-2">
              <GitCompareArrows className="w-4 h-4" />
              Compare Products
            </span>
            {compareIds.length > 0 && (
              <span className="font-mono text-xs font-semibold text-[#1D4ED8]">
                {compareIds.length}/3
              </span>
            )}
          </Link>
        )}
        <Link
          to="/explore"
          className="flex items-center justify-between px-3 py-2 text-sm font-medium text-[#4B5262] hover:text-[#111317] hover:bg-[#F2F3F5] rounded-md"
        >
          <span>Marketplace</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex bg-[#FAFAFB] text-[#111317]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#E4E6EB] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#111317]/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full border-r border-[#E4E6EB]">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E4E6EB] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#111317] hover:bg-[#F2F3F5] rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm truncate">
              <span className="text-[#666E80]">{config.heading}</span>
              <span className="text-[#CFD4DC]">/</span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-[#111317] truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <NotificationBell />
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back to home"
              className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border border-[#E4E6EB] bg-white text-[12.5px] font-semibold text-[#334155] hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#5B21F6] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Back</span>
            </button>
            {role === 'seller' && (
              <Link
                to="/dashboard/seller/products/add"
                className="hidden sm:inline-flex items-center px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                New Product
              </Link>
            )}
            {role === 'buyer' && (
              <Link
                to="/explore"
                className="hidden sm:inline-flex items-center px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                Browse Assets
              </Link>
            )}
            {role === 'admin' && (
              <Link
                to="/dashboard/admin/products"
                className="hidden sm:inline-flex items-center px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                Review Queue
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-7 max-w-[1600px]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
