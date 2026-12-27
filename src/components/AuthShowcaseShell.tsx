import type { ReactNode } from 'react';
import {
  ArrowRight,
  Box,
  Headphones,
  Rocket,
  ShieldCheck,
  Store,
  Users,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const AUTH_LAPTOP_ART = '/src/assets/images/auth_store_laptop_1798295549389.jpg';
const SELLER_BACKDROP_ART = '/src/assets/images/sell_studio_banner_1798318700835.jpg';

const TRUST_TILES = [
  { icon: Zap, label: 'Instant', sub: 'Download', color: 'text-[#FBBF24]' },
  { icon: ShieldCheck, label: 'Secure', sub: 'Payment', color: 'text-[#34D399]' },
  { icon: Users, label: 'Trusted', sub: 'Creators', color: 'text-[#93C5FD]' },
  { icon: Headphones, label: 'Direct', sub: 'Support', color: 'text-[#67E8F9]' },
];

export function AuthShowcaseShell({
  children,
  cardClassName = '',
  cardPaddingClassName = '',
  desktopCardClassName = '',
  variant = 'default',
}: {
  children: ReactNode;
  cardClassName?: string;
  cardPaddingClassName?: string;
  desktopCardClassName?: string;
  variant?: 'default' | 'seller';
}) {
  if (variant === 'seller') {
    return (
      <div className="relative flex-1 w-full min-h-[100dvh] md:h-[100dvh] pt-[80px] sm:pt-[84px] md:pt-[76px] lg:pt-[74px] pb-6 md:pb-0 overflow-hidden flex flex-col justify-center bg-[#090C24]">
        {/* Full-bleed Seller Studio Aurora Backdrop */}
        <img
          src={SELLER_BACKDROP_ART}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070A1F]/88 via-[#0F1338]/48 to-[#070A1F]/74"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070A1F]/72 via-transparent to-[#070A1F]/48"
        />

        <div className="relative z-10 w-full max-w-[540px] md:max-w-[960px] lg:max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 md:py-4 xl:py-6 flex flex-col md:grid md:grid-cols-12 md:gap-6 lg:gap-8 md:items-center md:h-full md:min-h-0">
          {/* Left Seller Info Showcase (Tablet & Desktop) */}
          <div className="hidden md:flex md:col-span-5 lg:col-span-6 flex-col justify-center min-h-0 h-full pr-2 space-y-5 lg:space-y-6">
            <div className="space-y-3 lg:space-y-4">
              <h1 className="font-display text-[2rem] lg:text-[clamp(2.35rem,3.6vw,3.35rem)] leading-[1.05] font-bold tracking-[-0.032em] text-white drop-shadow-[0_6px_28px_rgba(7,10,31,0.45)]">
                Launch Your{' '}
                <span className="bg-gradient-to-r from-[#C4B5FD] via-[#A78BFA] to-[#60A5FA] bg-clip-text text-transparent">
                  Creator Studio
                </span>
              </h1>
              <p className="text-[13px] lg:text-[15.5px] leading-[1.6] text-white/82 max-w-[44ch]">
                Share your store details for administrator review. Approved creators publish digital products with protected delivery and keep 90% of every verified order.
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.1] backdrop-blur-md border border-white/[0.2] p-4 lg:p-5 max-w-[460px] grid grid-cols-2 gap-4 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.5)]">
              <div>
                <p className="text-[11px] lg:text-[12px] text-white/65">Creator Share</p>
                <p className="font-display text-[20px] lg:text-[24px] font-bold text-white tabular-nums leading-tight mt-0.5">
                  90%
                </p>
              </div>
              <div>
                <p className="text-[11px] lg:text-[12px] text-white/65">Platform Fee</p>
                <p className="font-display text-[20px] lg:text-[24px] font-bold text-white tabular-nums leading-tight mt-0.5">
                  10%
                </p>
              </div>
              <div className="pt-3 border-t border-white/15">
                <p className="text-[11px] lg:text-[12px] text-white/65">Max File Size</p>
                <p className="font-display text-[15px] lg:text-[16px] font-semibold text-white mt-0.5">
                  25 MB private upload
                </p>
              </div>
              <div className="pt-3 border-t border-white/15">
                <p className="text-[11px] lg:text-[12px] text-white/65">Approval Process</p>
                <p className="font-display text-[15px] lg:text-[16px] font-semibold text-white mt-0.5">
                  Admin moderated
                </p>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-4 text-[13px] font-medium text-white/80">
              <Link to="/become-a-seller" className="hover:text-white underline underline-offset-4">
                Seller Overview
              </Link>
              <span className="text-white/30" aria-hidden="true">·</span>
              <Link to="/contact" className="hover:text-white underline underline-offset-4">
                Need Help?
              </Link>
            </div>
          </div>

          {/* Right Elevated White Application Card */}
          <div className="md:col-span-7 lg:col-span-6 flex items-center justify-center md:justify-end min-h-0 md:h-full">
            <div
              className={`w-full rounded-[26px] sm:rounded-[28px] bg-white border border-white/95 overflow-hidden flex flex-col shadow-[0_30px_76px_-18px_rgba(4,6,22,0.68),0_6px_22px_-8px_rgba(15,23,42,0.12)] md:max-h-[calc(100dvh-110px)] ${cardClassName} ${desktopCardClassName}`}
            >
              <div className={`min-h-0 md:overflow-y-auto md:overscroll-contain pm-auth-scroll ${cardPaddingClassName}`}>
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-1 w-full min-h-[100dvh] md:h-[100dvh] pt-[80px] sm:pt-[84px] md:pt-[76px] lg:pt-[74px] pb-6 md:pb-0 overflow-hidden flex flex-col justify-center bg-[linear-gradient(155deg,#0B052B_0%,#1A0C5A_34%,#3D22B6_64%,#8C9CFF_88%,#EEF2FF_100%)] lg:bg-[linear-gradient(112deg,#0B052B_0%,#1D0E63_36%,#3D22B6_62%,#8C9CFF_82%,#EEF2FF_100%)]">
      {/* Mobile & Tablet (< lg) soft curved wave sweeping beneath the elevated white card */}
      <svg
        viewBox="0 0 800 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="lg:hidden pointer-events-none select-none absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="pmAuthMobileWave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.88" />
            <stop offset="52%" stopColor="#C7D2FE" stopOpacity="0.84" />
            <stop offset="100%" stopColor="#F5F7FF" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="pmAuthTabletWave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E0E7FF" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.94" />
          </linearGradient>
        </defs>
        {/* Mobile/small-tablet horizontal wave behind the card */}
        <path
          d="M0,440 C190,375 390,465 800,365 L800,1000 L0,1000 Z"
          fill="url(#pmAuthMobileWave)"
          className="md:hidden"
        />
        {/* Tablet diagonal mist matching PC split */}
        <path
          d="M445,0 C395,240 475,460 365,730 C305,875 215,950 130,1000 L800,1000 L800,0 Z"
          fill="url(#pmAuthTabletWave)"
          className="hidden md:block"
        />
      </svg>

      {/* Desktop (lg+) lush curved atmospheric wave backdrop flowing into the light right panel */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="hidden lg:block pointer-events-none select-none absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="pmAuthRightMist" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.92" />
            <stop offset="48%" stopColor="#C7D2FE" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#F5F7FF" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="pmAuthLowerSweep" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#818CF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        <path
          d="M930,0 C835,210 1005,400 845,635 C725,810 530,855 350,900 L1440,900 L1440,0 Z"
          fill="url(#pmAuthRightMist)"
        />
        <path
          d="M0,745 C290,715 510,835 790,775 C1040,720 1245,620 1440,665 L1440,900 L0,900 Z"
          fill="url(#pmAuthLowerSweep)"
          opacity="0.58"
        />
      </svg>

      {/* Soft ambient luminous glow halos */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-[280px] sm:w-[360px] lg:w-[420px] h-[280px] sm:h-[360px] lg:h-[420px] rounded-full bg-[#4F46E5]/30 blur-[90px] lg:blur-[110px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-[10%] left-[38%] lg:top-[14%] lg:left-[32%] w-[260px] sm:w-[360px] lg:w-[440px] h-[260px] sm:h-[360px] lg:h-[440px] rounded-full bg-[#7C3AED]/32 blur-[90px] lg:blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="hidden sm:block pointer-events-none absolute -bottom-24 left-[20%] w-[320px] lg:w-[380px] h-[320px] lg:h-[380px] rounded-full bg-[#3B82F6]/28 blur-[100px] lg:blur-[110px]"
        aria-hidden="true"
      />

      {/* Subtle floating dot matrix accent */}
      <div
        className="hidden lg:grid pointer-events-none absolute top-[104px] left-[48%] grid-cols-5 gap-2.5 opacity-30"
        aria-hidden="true"
      >
        {Array.from({ length: 20 }).map((_, i) => (
          <span key={`ad-${i}`} className="w-1 h-1 rounded-full bg-white" />
        ))}
      </div>

      {/* Main Responsive Content Container */}
      <div className="relative z-10 w-full max-w-[540px] md:max-w-[960px] lg:max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 md:py-4 xl:py-6 flex flex-col md:grid md:grid-cols-12 md:gap-5 lg:gap-6 xl:gap-8 md:items-center md:h-full md:min-h-0">
        {/* === TABLET SPLIT (md..lg-1) Left Showcase Column === */}
        <div className="hidden md:flex lg:hidden md:col-span-5 flex-col justify-center min-h-0 h-full pr-1">
          <div className="inline-flex self-start items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.11] backdrop-blur-md border border-white/[0.18] text-white/95 text-[10.5px] font-semibold shadow-[0_6px_18px_-6px_rgba(0,0,0,0.28)] whitespace-nowrap">
            <Rocket className="w-3 h-3 text-[#F472B6] shrink-0" aria-hidden="true" />
            <span>Ultimate Digital Marketplace</span>
          </div>

          <h1 className="mt-2.5 font-display text-[2.1rem] leading-[1.03] font-bold tracking-[-0.03em] text-white">
            Welcome to
            <span className="block relative w-fit mt-0.5">
              <span className="bg-gradient-to-r from-white via-[#C4B5FD] to-[#60A5FA] bg-clip-text text-transparent">
                PixelMart
              </span>
              <svg
                viewBox="0 0 260 14"
                fill="none"
                aria-hidden="true"
                className="block absolute left-0 -bottom-1.5 w-[94%] h-2.5 pointer-events-none"
              >
                <defs>
                  <linearGradient id="pmAuthTitleArcTab" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#9333EA" />
                    <stop offset="55%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.25" />
                  </linearGradient>
                </defs>
                <path
                  d="M3 10.5C75 2.5 168 1.5 256 8.5"
                  stroke="url(#pmAuthTitleArcTab)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-2.5 text-[12.5px] leading-[1.45] text-indigo-100/85 max-w-[30ch]">
            A <strong className="font-semibold text-white">multi-vendor marketplace</strong> for creators to publish, sell, and securely deliver digital craft.
          </p>

          {/* Centered 3D Storefront Laptop Artwork (zero overlap with text on tablet) */}
          <div
            className="pointer-events-none select-none my-1.5 mx-auto w-[160px] aspect-square shrink-0"
            aria-hidden="true"
          >
            <img
              src={AUTH_LAPTOP_ART}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded-full [mask-image:radial-gradient(closest-side,#000_64%,transparent_100%)] drop-shadow-[0_22px_42px_rgba(24,10,72,0.55)]"
            />
          </div>

          {/* 4 Compact Frosted Feature Icon Tiles */}
          <div className="grid grid-cols-4 gap-1.5">
            {TRUST_TILES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={`tab-${item.label}-${item.sub}`}
                  className="rounded-[12px] bg-white/[0.11] backdrop-blur-md border border-white/[0.18] px-1 py-2 flex flex-col items-center text-center shadow-[0_8px_18px_-10px_rgba(0,0,0,0.35)]"
                >
                  <Icon className={`w-3.5 h-3.5 ${item.color} shrink-0`} aria-hidden="true" />
                  <span className="mt-1 text-[9.5px] font-semibold text-white leading-[1.18]">
                    {item.label}
                    <br />
                    {item.sub}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Action CTAs */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] text-white text-[12px] font-semibold shadow-[0_10px_22px_-8px_rgba(91,33,246,0.6)] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
            >
              <span>Explore Marketplace</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to="/become-a-seller"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/[0.1] backdrop-blur-md border border-white/[0.22] text-white/95 text-[11.5px] font-semibold hover:bg-white/[0.18] transition-colors whitespace-nowrap shrink-0"
            >
              <Store className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" aria-hidden="true" />
              <span>Sell</span>
            </Link>
          </div>

          {/* Compact Translucent Platform Guarantee Strip */}
          <div className="mt-3.5 rounded-2xl bg-white/[0.12] backdrop-blur-md border border-white/[0.2] px-3 py-2.5 flex items-center justify-between gap-2 shadow-[0_14px_30px_-16px_rgba(0,0,0,0.4)]">
            <div className="min-w-0 text-center flex-1">
              <p className="font-display text-[13.5px] font-bold text-white leading-none tabular-nums">90%</p>
              <p className="text-[9.5px] text-indigo-100/80 mt-0.5 whitespace-nowrap">Payout</p>
            </div>
            <div className="w-px h-6 bg-white/20 shrink-0" aria-hidden="true" />
            <div className="min-w-0 text-center flex-1">
              <p className="font-display text-[13.5px] font-bold text-white leading-none tabular-nums">6</p>
              <p className="text-[9.5px] text-indigo-100/80 mt-0.5 whitespace-nowrap">Categories</p>
            </div>
            <div className="w-px h-6 bg-white/20 shrink-0" aria-hidden="true" />
            <div className="min-w-0 text-center flex-1">
              <p className="font-display text-[13.5px] font-bold text-white leading-none">100%</p>
              <p className="text-[9.5px] text-indigo-100/80 mt-0.5 whitespace-nowrap">Private</p>
            </div>
          </div>
        </div>

        {/* === DESKTOP (lg+) Left Brand Showcase Column === */}
        <div className="hidden lg:flex lg:col-span-7 relative flex-col justify-center min-h-0 h-full pr-2">
          {/* Vibrant 3D Storefront Laptop Artwork seamlessly blended into the deep indigo backdrop */}
          <div
            className="pointer-events-none select-none absolute right-[-28px] xl:right-[-18px] top-1/2 -translate-y-1/2 w-[310px] xl:w-[400px] aspect-square"
            aria-hidden="true"
          >
            <img
              src={AUTH_LAPTOP_ART}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded-full [mask-image:radial-gradient(closest-side,#000_64%,transparent_100%)] drop-shadow-[0_24px_48px_rgba(24,10,72,0.55)]"
            />
          </div>

          {/* Foreground Copy Block */}
          <div className="relative z-10 max-w-[390px] xl:max-w-[430px]">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.1] backdrop-blur-md border border-white/[0.18] text-white/92 text-[11.5px] font-semibold shadow-[0_6px_18px_-6px_rgba(0,0,0,0.28)]">
              <Rocket className="w-3.5 h-3.5 text-[#F472B6] shrink-0" aria-hidden="true" />
              <span>The Ultimate Digital Marketplace</span>
            </div>

            <h1 className="mt-3.5 font-display text-[clamp(2.35rem,3.6vw,3.45rem)] leading-[1.03] font-bold tracking-[-0.03em] text-white">
              Welcome to
              <span className="block relative w-fit mt-0.5">
                <span className="bg-gradient-to-r from-white via-[#C4B5FD] to-[#60A5FA] bg-clip-text text-transparent">
                  PixelMart
                </span>
                <svg
                  viewBox="0 0 260 14"
                  fill="none"
                  aria-hidden="true"
                  className="block absolute left-0 -bottom-1.5 w-[94%] h-3 pointer-events-none"
                >
                  <defs>
                    <linearGradient id="pmAuthTitleArc" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#9333EA" />
                      <stop offset="55%" stopColor="#6366F1" />
                      <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M3 10.5C75 2.5 168 1.5 256 8.5"
                    stroke="url(#pmAuthTitleArc)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-4 text-[13.5px] xl:text-[14.5px] leading-[1.58] text-indigo-100/85 max-w-[36ch]">
              A <strong className="font-semibold text-white">multi-vendor digital marketplace</strong> for independent creators to publish, sell, and securely deliver UI kits, templates, source code, graphics, e-books, and decks.
            </p>

            {/* 4 Compact Frosted Feature Icon Tiles */}
            <div className="mt-4 xl:mt-5 grid grid-cols-4 gap-2 xl:gap-2.5 max-w-[356px]">
              {TRUST_TILES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={`${item.label}-${item.sub}`}
                    className="rounded-[14px] bg-white/[0.1] backdrop-blur-md border border-white/[0.16] px-2 py-2.5 flex flex-col items-center text-center shadow-[0_8px_20px_-10px_rgba(0,0,0,0.35)]"
                  >
                    <Icon className={`w-4 h-4 xl:w-[18px] xl:h-[18px] ${item.color} shrink-0`} aria-hidden="true" />
                    <span className="mt-1.5 text-[10px] xl:text-[10.5px] font-semibold text-white leading-[1.2]">
                      {item.label}
                      <br />
                      {item.sub}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Action CTAs */}
            <div className="mt-4 xl:mt-5 flex items-center gap-3">
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] text-white text-[13px] font-semibold shadow-[0_12px_26px_-8px_rgba(91,33,246,0.6)] hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 transition-all whitespace-nowrap shrink-0"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/become-a-seller"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.08] backdrop-blur-md border border-white/[0.22] text-white/95 text-[12.5px] font-semibold hover:bg-white/[0.16] transition-colors whitespace-nowrap shrink-0"
              >
                <Store className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" aria-hidden="true" />
                <span>Become a Seller</span>
              </Link>
            </div>
          </div>

          {/* Bottom Translucent Glass Platform Guarantee Strip (real PixelMart terms, no fake counts) */}
          <div className="relative z-10 mt-5 xl:mt-6 rounded-2xl bg-white/[0.11] backdrop-blur-md border border-white/[0.2] px-4 xl:px-5 py-3 flex items-center justify-between gap-4 max-w-[490px] shadow-[0_16px_36px_-18px_rgba(0,0,0,0.4)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <Users className="w-5 h-5 text-[#C4B5FD] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-display text-[15px] font-bold text-white leading-none tabular-nums">
                  90%
                </p>
                <p className="text-[10.5px] text-indigo-100/80 mt-0.5 whitespace-nowrap">
                  Creator Payout
                </p>
              </div>
            </div>
            <div className="w-px h-7 bg-white/20 shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-2.5 min-w-0">
              <Box className="w-5 h-5 text-[#93C5FD] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-display text-[15px] font-bold text-white leading-none tabular-nums">
                  6
                </p>
                <p className="text-[10.5px] text-indigo-100/80 mt-0.5 whitespace-nowrap">
                  Asset Categories
                </p>
              </div>
            </div>
            <div className="w-px h-7 bg-white/20 shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-5 h-5 text-[#FDE047] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-display text-[15px] font-bold text-white leading-none">
                  100%
                </p>
                <p className="text-[10.5px] text-indigo-100/80 mt-0.5 whitespace-nowrap">
                  Private Delivery
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* === RIGHT / LOWER Elevated White Auth Card (Unified across Mobile, Tablet & PC) === */}
        <div className="md:col-span-7 lg:col-span-5 flex items-center justify-center md:justify-end min-h-0 md:h-full">
          <div
            className={`w-full rounded-[26px] sm:rounded-[28px] bg-white border border-white/95 overflow-hidden flex flex-col shadow-[0_26px_64px_-18px_rgba(24,12,86,0.34),0_6px_22px_-8px_rgba(15,23,42,0.08)] lg:shadow-[0_30px_72px_-18px_rgba(24,12,86,0.34),0_6px_22px_-8px_rgba(15,23,42,0.08)] md:max-h-[calc(100dvh-110px)] ${cardClassName} ${desktopCardClassName}`}
          >
            <div className={`min-h-0 md:overflow-y-auto md:overscroll-contain pm-auth-scroll ${cardPaddingClassName}`}>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
