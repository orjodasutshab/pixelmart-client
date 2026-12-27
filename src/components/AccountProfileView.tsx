import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  CreditCard,
  Download,
  Gift,
  Heart,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  ShoppingBag,
  Star,
  Store,
  User,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { PublicUser } from '../types';
import { UserAvatar } from './ProductArtwork';
import { ProfileEditor } from './ProfileEditor';

const IDENTITY_BADGE_ART = '/src/assets/images/profile_identity_badge_1798301475814.jpg';
const SELLER_STORE_ART = '/src/assets/images/profile_seller_store_1798301476226.jpg';

interface NavEntry {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  active?: boolean;
  meta?: string;
}

export function AccountProfileView() {
  const { user, updateUserState, logout } = useApp();
  const navigate = useNavigate();
  const [quickUploading, setQuickUploading] = useState(false);

  if (!user) return null;

  const wishlistCount = Array.isArray(user.wishlist) ? user.wishlist.length : 0;
  const rewardPoints = typeof user.rewardPoints === 'number' && user.rewardPoints > 0 ? user.rewardPoints : 0;

  const navItems: NavEntry[] =
    user.role === 'seller'
      ? [
          { label: 'My Profile', to: '/profile', icon: User, active: true },
          { label: 'Seller Dashboard', to: '/dashboard/seller', icon: LayoutDashboard },
          { label: 'My Products', to: '/dashboard/seller/products', icon: Package },
          { label: 'Sales', to: '/dashboard/seller/sales', icon: ShoppingBag },
          { label: 'Earnings', to: '/dashboard/seller/earnings', icon: CreditCard },
          { label: 'Reviews', to: '/dashboard/seller/reviews', icon: Star },
          { label: 'Messages', to: '/dashboard/seller/messages', icon: MessageSquare },
        ]
      : user.role === 'admin'
        ? [
            { label: 'My Profile', to: '/profile', icon: User, active: true },
            { label: 'Admin Dashboard', to: '/dashboard/admin', icon: LayoutDashboard },
            { label: 'Users', to: '/dashboard/admin/users', icon: Users },
            { label: 'Sellers', to: '/dashboard/admin/sellers', icon: Store },
            { label: 'Products', to: '/dashboard/admin/products', icon: Package },
            { label: 'Orders', to: '/dashboard/admin/orders', icon: ShoppingBag },
            { label: 'Analytics', to: '/dashboard/admin/payments', icon: BarChart3 },
          ]
        : [
            { label: 'My Profile', to: '/profile', icon: User, active: true },
            { label: 'My Purchases', to: '/dashboard/buyer/purchases', icon: ShoppingBag },
            { label: 'My Downloads', to: '/dashboard/buyer/downloads', icon: Download },
            {
              label: 'Rewards',
              to: '/dashboard/buyer/rewards',
              icon: Gift,
              meta: rewardPoints > 0 ? `${rewardPoints} pts` : undefined,
            },
            {
              label: 'Wishlist',
              to: '/dashboard/buyer/wishlist',
              icon: Heart,
              meta: wishlistCount > 0 ? `${wishlistCount}` : undefined,
            },
            { label: 'Reviews', to: '/dashboard/buyer/reviews', icon: Star },
            { label: 'Messages', to: '/dashboard/buyer/messages', icon: MessageSquare },
          ];

  const supportPath =
    user.role === 'seller'
      ? '/dashboard/seller/support'
      : user.role === 'admin'
        ? '/dashboard/admin/support'
        : '/dashboard/buyer/support';

  const handleQuickAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Please select a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be 2MB or smaller.');
      return;
    }
    const form = new FormData();
    form.append('file', file);
    setQuickUploading(true);
    try {
      const uploaded = await apiRequest<{ url: string }>('/api/uploads/image', {
        method: 'POST',
        body: form,
      });
      const updated = await apiRequest<{ user: PublicUser }>('/api/auth/profile', {
        method: 'PATCH',
        body: {
          name: user.name,
          phone: user.phone || '',
          bio: user.bio || '',
          photo: uploaded.url,
          ...(user.role === 'seller'
            ? {
                storeName: user.storeName || '',
                storeDescription: user.storeDescription || '',
              }
            : {}),
        },
      });
      updateUserState(updated.user);
      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update photo.');
    } finally {
      setQuickUploading(false);
      e.target.value = '';
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-14 lg:pt-5 lg:pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[252px_minmax(0,1fr)_258px] gap-5 xl:gap-6 items-start">
        {/* Left Account Navigation Sidebar */}
        <aside className="rounded-[24px] bg-white border border-[#E6E9F5] shadow-[0_16px_42px_-22px_rgba(30,27,75,0.16)] p-4 lg:sticky lg:top-[88px] space-y-4">
          <div className="flex flex-col items-center text-center pt-2 pb-1">
            <div className="relative">
              <div className="rounded-full p-1 bg-gradient-to-br from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] shadow-[0_10px_24px_-10px_rgba(91,33,246,0.5)]">
                <div className="rounded-full bg-white p-0.5">
                  <UserAvatar src={user.photo} name={user.name} size="lg" />
                </div>
              </div>
              <label
                aria-label={quickUploading ? 'Uploading profile photo' : 'Change profile photo'}
                className={`absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-[#5B21F6] text-white border-2 border-white shadow-md flex items-center justify-center cursor-pointer hover:bg-[#4338CA] transition-colors ${
                  quickUploading ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleQuickAvatar}
                  className="sr-only"
                />
              </label>
            </div>
            <h2 className="mt-3 font-display text-[15.5px] font-bold text-[#0A0D14] leading-snug max-w-full truncate">
              {user.name}
            </h2>
            <p className="text-[11.5px] text-[#64748B] max-w-full truncate">
              {user.email}
            </p>
          </div>

          <nav aria-label="Account navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all whitespace-nowrap ${
                    item.active
                      ? 'bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#3B82F6] text-white shadow-[0_10px_22px_-10px_rgba(91,33,246,0.58)]'
                      : 'text-[#334155] hover:bg-[#F5F3FF] hover:text-[#5B21F6]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.meta && (
                    <span
                      className={`text-[11.5px] font-bold tabular-nums shrink-0 ${
                        item.active ? 'text-white/95' : 'text-[#5B21F6]'
                      }`}
                    >
                      {item.meta}
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="my-2 border-t border-[#EBEEF7]" />

            <Link
              to={supportPath}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-[#334155] hover:bg-[#F5F3FF] hover:text-[#5B21F6] transition-colors whitespace-nowrap"
            >
              <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Help &amp; Support</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold text-[#475569] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </nav>

          {/* Buyer-only Seller Application Promo Card */}
          {user.role === 'buyer' && (
            <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1E0B63_0%,#4F25E6_60%,#2563EB_100%)] p-4 text-white shadow-[0_14px_28px_-14px_rgba(67,56,202,0.58)]">
              <div
                className="pointer-events-none select-none absolute -right-4 -bottom-4 w-24 h-24 opacity-90"
                aria-hidden="true"
              >
                <img
                  src={SELLER_STORE_ART}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full [mask-image:radial-gradient(closest-side,#000_64%,transparent_100%)]"
                />
              </div>
              <div className="relative z-10 max-w-[148px]">
                <div className="flex items-center gap-1.5 text-[12.5px] font-bold leading-tight">
                  <Store className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" aria-hidden="true" />
                  <span>Become a Seller</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-indigo-100/90">
                  Start selling your digital products with 90% payout.
                </p>
                <Link
                  to="/become-a-seller"
                  className="mt-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-[#4338CA] text-[11.5px] font-bold shadow-sm hover:bg-[#EEF2FF] transition-colors whitespace-nowrap"
                >
                  <span>Apply Now</span>
                  <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </aside>

        {/* Center Main Profile Content */}
        <div className="min-w-0">
          <ProfileEditor includeSellerFields={user.role === 'seller'} />
        </div>

        {/* Right Identity Card (xl+) */}
        <aside className="hidden xl:block lg:sticky lg:top-[88px]">
          <div className="relative overflow-hidden rounded-[24px] bg-white border border-[#E6E9F5] shadow-[0_16px_42px_-22px_rgba(30,27,75,0.16)] px-6 pt-7 pb-14 text-center">
            <div className="mx-auto w-[176px] aspect-square">
              <img
                src={IDENTITY_BADGE_ART}
                alt="Profile identity badge illustration"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain mix-blend-multiply"
              />
            </div>

            <h3 className="mt-2 font-display text-[1.45rem] leading-[1.12] font-bold tracking-[-0.025em] text-[#0A0D14]">
              Your Profile
              <span className="block bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] bg-clip-text text-transparent">
                Your Identity
              </span>
            </h3>

            <p className="mt-2.5 text-[12.5px] leading-[1.55] text-[#525B76]">
              Keep your information up to date to build trust with buyers and creators.
            </p>

            <ul className="mt-5 space-y-2.5 text-left text-[12.5px] text-[#334155]">
              {[
                'Manage your account details',
                'Keep orders & downloads synced',
                'Protect access with strong security',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#5B21F6] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="leading-snug">{line}</span>
                </li>
              ))}
            </ul>

            {/* Soft bottom wave accent */}
            <svg
              viewBox="0 0 300 72"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none select-none absolute bottom-0 inset-x-0 w-full h-14"
            >
              <defs>
                <linearGradient id="pmIdWaveBack" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#9333EA" stopOpacity="0.88" />
                  <stop offset="55%" stopColor="#5B21F6" stopOpacity="0.86" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.88" />
                </linearGradient>
                <linearGradient id="pmIdWaveFront" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.55" />
                </linearGradient>
              </defs>
              <path d="M0,36 C70,10 140,62 215,32 C255,16 280,22 300,30 L300,72 L0,72 Z" fill="url(#pmIdWaveBack)" />
              <path d="M0,48 C65,64 150,18 228,44 C262,56 282,42 300,36 L300,72 L0,72 Z" fill="url(#pmIdWaveFront)" />
            </svg>
          </div>
        </aside>
      </div>
    </div>
  );
}
