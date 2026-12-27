import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  FileCheck2,
  Gem,
  Globe,
  Laptop,
  Layers,
  LayoutGrid,
  Lock,
  Monitor,
  Palette,
  Rocket,
  Sparkles,
  Timer,
  Users,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PersonalizedSection } from '../components/PersonalizedSection';
import { RecentlyViewedSection } from '../components/RecentlyViewedSection';
import { ProductArtwork, UserAvatar } from '../components/ProductArtwork';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { CardGridSkeleton, SectionReveal, StarRating } from '../components/StateViews';
import { useApp } from '../context/AppContext';
import { apiRequest, safeExternalHref } from '../lib/api';
import type { Category, CreatorSummary, Product, Review } from '../types';

const MOBILE_HERO_ILLUSTRATION = '/src/assets/images/mobile_hero_illustration_1798015369944.jpg';

const MOBILE_CREATOR_META: Record<
  string,
  {
    portrait: string;
    badges: { label: string; icon?: 'palette' | 'laptop' | 'layers' | 'book' }[];
  }
> = {
  usr_seller_kenji: {
    portrait: '/src/assets/images/creator_kenji_portrait_1798226562776.jpg',
    badges: [
      { label: 'Art Director', icon: 'palette' },
      { label: 'Design Lead' },
    ],
  },
  usr_seller_tariq: {
    portrait: '/src/assets/images/creator_tariq_portrait_1798226560919.jpg',
    badges: [{ label: 'Full-Stack', icon: 'laptop' }],
  },
  usr_seller_clara: {
    portrait: '/src/assets/images/creator_clara_portrait_1798226564135.jpg',
    badges: [
      { label: 'Systems Designer', icon: 'layers' },
      { label: 'UI Kits' },
    ],
  },
  usr_seller_elena: {
    portrait: '/src/assets/images/creator_elena_portrait_1798226565769.jpg',
    badges: [
      { label: 'Editorial', icon: 'book' },
      { label: 'Author' },
    ],
  },
};

function MobileCreatorBadgeIcon({
  icon,
}: {
  icon?: 'palette' | 'laptop' | 'layers' | 'book';
}) {
  if (icon === 'palette') {
    return <Palette className="w-3 h-3 text-[#7C3AED] shrink-0" aria-hidden="true" />;
  }
  if (icon === 'laptop') {
    return <Laptop className="w-3 h-3 text-[#2563EB] shrink-0" aria-hidden="true" />;
  }
  if (icon === 'layers') {
    return <Layers className="w-3 h-3 text-[#6366F1] shrink-0" aria-hidden="true" />;
  }
  if (icon === 'book') {
    return <BookOpen className="w-3 h-3 text-[#0284C7] shrink-0" aria-hidden="true" />;
  }
  return null;
}

function MobileCreatorAvatar({
  src,
  fallbackSrc,
  name,
}: {
  src?: string;
  fallbackSrc?: string;
  name: string;
}) {
  const [failed, setFailed] = useState(false);
  const candidate =
    src && ((src.startsWith('/') && !src.startsWith('//')) || safeExternalHref(src))
      ? src
      : fallbackSrc || '';
  const initials = (name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="w-[70px] h-[70px] rounded-full p-[2.5px] bg-gradient-to-br from-[#A855F7] via-[#818CF8] to-[#93C5FD] shrink-0 shadow-[0_6px_16px_-8px_rgba(91,33,246,0.45)]">
      <div className="w-full h-full rounded-full p-[2px] bg-white overflow-hidden">
        {candidate && !failed ? (
          <img
            src={candidate}
            alt={name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full rounded-full object-cover object-top bg-[#E2E8F0]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full rounded-full bg-[#0B0F19] text-white font-display font-bold text-[17px] flex items-center justify-center tracking-tight"
          >
            {initials || 'PM'}
          </div>
        )}
      </div>
    </div>
  );
}

function MobileAutoSlider<T>({
  items,
  getKey,
  getLabel,
  ariaLabel,
  renderItem,
}: {
  items: T[];
  getKey: (item: T) => string;
  getLabel: (item: T, index: number) => string;
  ariaLabel: string;
  renderItem: (item: T) => ReactNode;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = items.length;

  useEffect(() => {
    if (count <= 1) return;
    if (activeIndex >= count) setActiveIndex(0);
  }, [count, activeIndex]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % count);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  const safeIndex = activeIndex % count;
  const activeItem = items[safeIndex];

  const goPrev = () => {
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const goNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % count);
  };

  const handleTouchStart = (e: TouchEvent) => {
    setPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start !== null && count > 1) {
      const delta = (e.changedTouches[0]?.clientX ?? start) - start;
      if (Math.abs(delta) > 40) {
        if (delta > 0) {
          goNext();
        } else {
          goPrev();
        }
      }
    }
    setPaused(false);
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStartX.current = null;
        setPaused(false);
      }}
    >
      <div className="relative">
        <div className="relative overflow-x-clip py-2 -mx-1 px-1">
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.div
              key={getKey(activeItem)}
              custom={direction}
              variants={{
                enter: (dir: 1 | -1) => ({ x: dir === 1 ? '-100%' : '100%', opacity: 0.25 }),
                center: { x: '0%', opacity: 1 },
                exit: (dir: 1 | -1) => ({ x: dir === 1 ? '100%' : '-100%', opacity: 0.25 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              {renderItem(activeItem)}
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={`Previous ${ariaLabel}`}
              className="absolute -left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 border border-[#DCE2F0] text-[#0F172A] flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(15,23,42,0.22)] active:scale-95 transition-transform"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={`Next ${ariaLabel}`}
              className="absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 border border-[#DCE2F0] text-[#0F172A] flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(15,23,42,0.22)] active:scale-95 transition-transform"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5" role="tablist" aria-label={ariaLabel}>
          {items.map((item, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={`dot-${getKey(item)}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={getLabel(item, idx)}
                onClick={() => {
                  setDirection(idx >= safeIndex ? 1 : -1);
                  setActiveIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-6 bg-gradient-to-r from-[#8B2DF5] via-[#5B21F6] to-[#2563EB]'
                    : 'w-1.5 bg-[#CBD5E1]'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function MobileFeaturedCreatorsSlider({ creators }: { creators: CreatorSummary[] }) {
  return (
    <MobileAutoSlider
      items={creators}
      getKey={(creator) => creator.id}
      getLabel={(creator) => `View shop ${creator.storeName || creator.name}`}
      ariaLabel="featured creator"
      renderItem={(creator) => {
        const meta = MOBILE_CREATOR_META[creator.id];
        const roleBadges = meta?.badges || [{ label: 'Creator' }];
        const shopName = creator.storeName || creator.name;
        return (
          <Link
            to={`/creators/${creator.id}`}
            className="flex flex-col min-h-[224px] bg-white border border-white/95 rounded-[24px] p-5 shadow-[0_14px_34px_-16px_rgba(79,70,229,0.22),0_2px_10px_rgba(15,23,42,0.03)] active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center gap-4">
              <MobileCreatorAvatar
                src={creator.photo}
                fallbackSrc={meta?.portrait}
                name={shopName}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-display text-[17.5px] leading-[1.2] font-bold text-[#0A0D14] truncate">
                    {shopName}
                  </h3>
                  {creator.isVerifiedSeller && (
                    <BadgeCheck
                      className="w-[18px] h-[18px] text-white fill-[#4F46E5] shrink-0"
                      aria-label="Verified creator"
                    />
                  )}
                </div>
                {creator.storeName && creator.name !== creator.storeName && (
                  <p className="text-[13.5px] text-[#64748B] truncate mt-0.5">
                    {creator.name}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {roleBadges.map((badge) => (
                    <span
                      key={badge.label}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F8FAFC] border border-[#D8DDE8] text-[11px] font-medium text-[#1E293B] whitespace-nowrap"
                    >
                      <MobileCreatorBadgeIcon icon={badge.icon} />
                      <span>{badge.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-4 text-[13.5px] text-[#1E293B] leading-[1.52] line-clamp-2">
              {creator.bio}
            </p>
            <div className="mt-auto pt-3.5 flex items-center justify-between gap-2 border-t border-[#EEF2F6]">
              <div className="flex items-center gap-3 text-[12px] text-[#475569] tabular-nums min-w-0">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Box className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                  <span>{creator.productCount} published</span>
                </span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Sparkles className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                  <span>{creator.totalSales} sales</span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] border border-[#CBD5E1] bg-white text-[12px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)] whitespace-nowrap shrink-0">
                <span>View Profile</span>
                <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
              </span>
            </div>
          </Link>
        );
      }}
    />
  );
}

function MobileWhyPillarsSlider() {
  return (
    <MobileAutoSlider
      items={WHY_PILLARS}
      getKey={(pillar) => pillar.num}
      getLabel={(pillar) => `View reason ${pillar.title}`}
      ariaLabel="reason"
      renderItem={(pillar) => (
        <div className="flex flex-col min-h-[214px] bg-white border border-white/95 rounded-[24px] p-5 shadow-[0_14px_34px_-16px_rgba(79,70,229,0.22),0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center justify-center rounded-[8px] px-2.5 py-0.5 bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#9333EA] text-white font-mono text-[11.5px] font-bold tabular-nums shadow-[0_4px_10px_-3px_rgba(91,33,246,0.45)]">
                {pillar.num}
              </span>
              <h3 className="font-display text-[17.5px] leading-[1.24] font-bold tracking-[-0.02em] text-[#0A0D14] mt-2.5">
                {pillar.title}
              </h3>
            </div>
            <div className="pt-0.5 shrink-0">
              <MobilePillarIcon iconKey={pillar.iconKey} />
            </div>
          </div>

          <p className="text-[13.5px] text-[#334155] mt-2.5 leading-[1.52] line-clamp-3">
            {pillar.body}
          </p>

          <div className="mt-auto pt-3.5 border-t border-[#EEF2F6] flex flex-wrap items-center gap-2">
            {pillar.chips.map((chip) => {
              const ChipIcon = chip.icon;
              return (
                <span
                  key={chip.label}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] border border-[#D8DDE8] px-2.5 py-0.5 text-[11px] font-medium text-[#1E293B] whitespace-nowrap"
                >
                  <ChipIcon className={`w-3 h-3 shrink-0 ${chip.color}`} aria-hidden="true" />
                  <span>{chip.label}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}
    />
  );
}

function MobileReviewsSlider({ reviews }: { reviews: Review[] }) {
  return (
    <MobileAutoSlider
      items={reviews}
      getKey={(review) => review.id}
      getLabel={(review) => `View review by ${review.buyerName}`}
      ariaLabel="review"
      renderItem={(review) => {
        const initials = (review.buyerName || 'U')
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join('');
        return (
          <article className="flex flex-col min-h-[214px] bg-white border border-white/95 rounded-[24px] p-5 shadow-[0_14px_34px_-16px_rgba(79,70,229,0.22),0_2px_10px_rgba(15,23,42,0.03)]">
            <div className="flex items-center justify-between gap-3">
              <StarRating value={review.rating} />
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] text-[11px] font-mono font-semibold text-[#5B21F6] tabular-nums">
                {review.rating}.0 / 5
              </span>
            </div>

            <p className="mt-3.5 text-[14px] text-[#0A0D14] leading-[1.55] line-clamp-4">
              &ldquo;{review.comment}&rdquo;
            </p>

            <div className="mt-auto pt-3.5 border-t border-[#EEF2F6] flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full bg-gradient-to-br from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] text-white font-display text-[11px] font-bold flex items-center justify-center shrink-0"
                >
                  {initials || 'VB'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-[13px] font-bold text-[#0A0D14] truncate">
                      {review.buyerName}
                    </span>
                    <BadgeCheck
                      className="w-3.5 h-3.5 text-white fill-[#4F46E5] shrink-0"
                      aria-label="Verified buyer"
                    />
                  </div>
                  <p className="text-[11px] text-[#64748B]">Verified buyer</p>
                </div>
              </div>
              <Link
                to={`/products/${review.productId}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] border border-[#CBD5E1] bg-white text-[11px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)] whitespace-nowrap shrink-0 max-w-[140px]"
              >
                <span className="truncate">{review.productName}</span>
                <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </article>
        );
      }}
    />
  );
}

interface HomePayload {
  featured: Product[];
  trending: Product[];
  recent: Product[];
  creators: CreatorSummary[];
  reviews: Review[];
  categories: Category[];
}

const HERO_PREVIEWS = [
  {
    src: '/src/assets/images/asset_saas_ui_kit_1797601943338.jpg',
    label: 'UI Kits',
    subtitle: 'Figma & component systems',
    category: 'cat_ui_kits',
    icon: LayoutGrid,
    frameClass: 'from-white via-[#F5F3FF] to-[#DDD6FE]/80 ring-[#C4B5FD]/55 hover:ring-[#7C3AED]/65',
    badgeClass: 'bg-gradient-to-br from-[#A855F7] via-[#7C3AED] to-[#4F46E5]',
    scrimClass: 'from-[#1B0F45]/95 via-[#311B73]/52 to-transparent',
    arrowClass: 'bg-gradient-to-br from-[#8B5CF6] to-[#4F46E5] border-[#DDD6FE]/80 group-hover:from-[#9333EA] group-hover:to-[#2563EB]',
    sheenClass: 'from-[#C4B5FD]/25 via-transparent to-transparent',
    shadowClass: 'shadow-[0_18px_38px_-14px_rgba(91,33,246,0.34)] hover:shadow-[0_24px_46px_-14px_rgba(91,33,246,0.44)]',
  },
  {
    src: '/src/assets/images/asset_web_template_1797601944609.jpg',
    label: 'Website Templates',
    subtitle: 'Responsive landing & editorial sites',
    category: 'cat_web_templates',
    icon: Monitor,
    frameClass: 'from-white via-[#FDF4FF] to-[#E9D5FF]/80 ring-[#E879F9]/45 hover:ring-[#A855F7]/65',
    badgeClass: 'bg-gradient-to-br from-[#E879F9] via-[#A855F7] to-[#6D28D9]',
    scrimClass: 'from-[#240F46]/95 via-[#4A1D8F]/48 to-transparent',
    arrowClass: 'bg-gradient-to-br from-[#C026D3] to-[#6D28D9] border-[#F5D0FE]/80 group-hover:from-[#D946EF] group-hover:to-[#4F46E5]',
    sheenClass: 'from-[#F0ABFC]/22 via-transparent to-transparent',
    shadowClass: 'shadow-[0_18px_38px_-14px_rgba(147,51,234,0.32)] hover:shadow-[0_24px_46px_-14px_rgba(147,51,234,0.42)]',
  },
  {
    src: '/src/assets/images/asset_code_starter_1797601945248.jpg',
    label: 'Source Code',
    subtitle: 'TypeScript APIs & starter kits',
    category: 'cat_source_code',
    icon: Code2,
    frameClass: 'from-white via-[#EFF6FF] to-[#BFDBFE]/80 ring-[#93C5FD]/60 hover:ring-[#2563EB]/70',
    badgeClass: 'bg-gradient-to-br from-[#38BDF8] via-[#0EA5E9] to-[#1D4ED8]',
    scrimClass: 'from-[#071936]/95 via-[#1E3A8A]/52 to-transparent',
    arrowClass: 'bg-gradient-to-br from-[#0EA5E9] to-[#1D4ED8] border-[#BAE6FD]/80 group-hover:from-[#38BDF8] group-hover:to-[#2563EB]',
    sheenClass: 'from-[#93C5FD]/25 via-transparent to-transparent',
    shadowClass: 'shadow-[0_18px_38px_-14px_rgba(37,99,235,0.34)] hover:shadow-[0_24px_46px_-14px_rgba(37,99,235,0.44)]',
  },
  {
    src: '/src/assets/images/asset_icon_graphics_1797601946204.jpg',
    label: 'Graphics & Icons',
    subtitle: '3D renders & crisp vector packs',
    category: 'cat_graphics',
    icon: Layers,
    frameClass: 'from-white via-[#EEF2FF] to-[#C7D2FE]/85 ring-[#A5B4FC]/60 hover:ring-[#4F46E5]/70',
    badgeClass: 'bg-gradient-to-br from-[#818CF8] via-[#5B21F6] to-[#2563EB]',
    scrimClass: 'from-[#101336]/95 via-[#312E81]/50 to-transparent',
    arrowClass: 'bg-gradient-to-br from-[#6366F1] to-[#2563EB] border-[#C7D2FE]/80 group-hover:from-[#7C3AED] group-hover:to-[#1D4ED8]',
    sheenClass: 'from-[#A5B4FC]/25 via-transparent to-transparent',
    shadowClass: 'shadow-[0_18px_38px_-14px_rgba(79,70,229,0.34)] hover:shadow-[0_24px_46px_-14px_rgba(79,70,229,0.44)]',
  },
];

const QUICK_CATEGORIES = [
  { label: 'E-Books & Guides', category: 'cat_ebooks', icon: BookOpen, color: 'text-[#4F46E5]' },
  { label: 'Graphics & Icons', category: 'cat_graphics', icon: Palette, color: 'text-[#6D28D9]' },
  { label: 'Presentations', category: 'cat_presentations', icon: Monitor, color: 'text-[#5B21F6]' },
  { label: 'Source Code', category: 'cat_source_code', icon: Code2, color: 'text-[#2563EB]' },
  { label: 'UI Kits', category: 'cat_ui_kits', icon: LayoutGrid, color: 'text-[#7C3AED]' },
];

const WHY_PILLARS = [
  {
    num: '01',
    title: 'Server-Verified Checkout',
    body: 'Every total, coupon redemption, and payment settlement is validated strictly on the backend before order fulfillment unlocks.',
    iconKey: 'shield' as const,
    chips: [
      { label: 'Secure Payment', icon: Zap, color: 'text-[#D97706]' },
      { label: 'Verified', icon: CheckCircle2, color: 'text-[#16A34A]' },
    ],
  },
  {
    num: '02',
    title: 'Private Instant Downloads',
    body: 'Source archives and design files remain in protected private storage and stream only to verified purchasers from their library.',
    iconKey: 'cloud' as const,
    chips: [
      { label: 'Protected Files', icon: Lock, color: 'text-[#B45309]' },
      { label: 'Instant Access', icon: Timer, color: 'text-[#6D28D9]' },
    ],
  },
  {
    num: '03',
    title: '90% Creator Revenue',
    body: 'Independent studios keep 90% of every verified sale with a transparent 10% platform commission and real-time earnings ledgers.',
    iconKey: 'creators' as const,
    chips: [
      { label: 'Creator-First', icon: Users, color: 'text-[#7C3AED]' },
      { label: 'Global Delivery', icon: Globe, color: 'text-[#2563EB]' },
    ],
  },
  {
    num: '04',
    title: 'Moderated Asset Specs',
    body: 'Every submission is reviewed by marketplace moderators for accurate file formats, sizing, preview quality, and clear licensing.',
    iconKey: 'specs' as const,
    chips: [
      { label: 'Quality Reviewed', icon: BadgeCheck, color: 'text-[#5B21F6]' },
      { label: 'Clear Licensing', icon: FileCheck2, color: 'text-[#0284C7]' },
    ],
  },
];

function MobilePillarIcon({ iconKey }: { iconKey: (typeof WHY_PILLARS)[number]['iconKey'] }) {
  const gradId = `pmPillarGrad-${iconKey}`;
  const defs = (
    <defs>
      <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="52%" stopColor="#7C3AED" />
        <stop offset="100%" stopColor="#A855F7" />
      </linearGradient>
    </defs>
  );

  if (iconKey === 'shield') {
    return (
      <svg viewBox="0 0 48 48" fill="none" className="w-11 h-11 shrink-0 drop-shadow-[0_6px_12px_rgba(91,33,246,0.22)]" aria-hidden="true">
        {defs}
        <path
          d="M24 5L9 11.5V22.5C9 32.1 15.4 40.6 24 43.5C32.6 40.6 39 32.1 39 22.5V11.5L24 5Z"
          fill={`url(#${gradId})`}
          fillOpacity="0.16"
          stroke={`url(#${gradId})`}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 24.5L22 29L30.8 19.5"
          stroke={`url(#${gradId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (iconKey === 'cloud') {
    return (
      <svg viewBox="0 0 48 48" fill="none" className="w-11 h-11 shrink-0 drop-shadow-[0_6px_12px_rgba(91,33,246,0.22)]" aria-hidden="true">
        {defs}
        <path
          d="M14.5 32H13.5C8.8 32 5 28.4 5 23.9C5 19.8 8.2 16.4 12.4 15.9C13.9 10.7 18.7 7 24.5 7C31.4 7 37 12.3 37.2 19C40.5 19.8 43 22.6 43 26C43 29.3 40.2 32 36.7 32H33.5"
          fill={`url(#${gradId})`}
          fillOpacity="0.1"
          stroke={`url(#${gradId})`}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24 21V39M24 39L18.5 33.5M24 39L29.5 33.5"
          stroke={`url(#${gradId})`}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (iconKey === 'creators') {
    return (
      <svg viewBox="0 0 48 48" fill="none" className="w-11 h-11 shrink-0 drop-shadow-[0_6px_12px_rgba(91,33,246,0.22)]" aria-hidden="true">
        {defs}
        <circle cx="24" cy="24" r="16" fill={`url(#${gradId})`} fillOpacity="0.14" stroke={`url(#${gradId})`} strokeWidth="2.6" />
        <path
          d="M17.5 30.5L30.5 17.5"
          stroke={`url(#${gradId})`}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="18.5" cy="18.5" r="2.7" stroke={`url(#${gradId})`} strokeWidth="2.4" fill="white" />
        <circle cx="29.5" cy="29.5" r="2.7" stroke={`url(#${gradId})`} strokeWidth="2.4" fill="white" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 48" fill="none" className="w-11 h-11 shrink-0 drop-shadow-[0_6px_12px_rgba(91,33,246,0.22)]" aria-hidden="true">
      {defs}
      <rect
        x="10"
        y="7"
        width="28"
        height="34"
        rx="7"
        fill={`url(#${gradId})`}
        fillOpacity="0.14"
        stroke={`url(#${gradId})`}
        strokeWidth="2.6"
      />
      <path d="M17 17H31M17 24H25" stroke={`url(#${gradId})`} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M17.5 31.5L21 35L29 27.5" stroke={`url(#${gradId})`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const HOW_IT_WORKS = [
  {
    step: '01. Discover & Compare',
    detail: 'Filter by category, file format, rating, and price—or describe your brief in the AI Product Finder to surface relevant kits.',
  },
  {
    step: '02. Purchase Securely',
    detail: 'Apply valid discount codes, verify your order summary with itemized totals, and complete server-verified payment in seconds.',
  },
  {
    step: '03. Download & Ship',
    detail: 'Access your private files immediately from My Purchases, receive version update notifications, and leave verified feedback.',
  },
];

function HeroWaveBackdrop() {
  return (
    <div className="pointer-events-none select-none absolute inset-x-0 top-0 h-[840px] overflow-hidden" aria-hidden="true">
      {/* Desktop wave backdrop — velvety smooth curves, feathered glow halos & seamless bottom fade */}
      <svg
        viewBox="0 0 1440 840"
        preserveAspectRatio="none"
        className="hidden lg:block w-full h-full"
      >
        <defs>
          <filter id="pmWaveSoftBlur" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="22" />
          </filter>

          <linearGradient id="pmWaveBottomMaskGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="72%" stopColor="white" stopOpacity="1" />
            <stop offset="89%" stopColor="white" stopOpacity="0.45" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id="pmWaveBottomFade">
            <rect x="0" y="0" width="1440" height="840" fill="url(#pmWaveBottomMaskGrad)" />
          </mask>

          <linearGradient id="pmWaveLeftTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7C12F8" stopOpacity="0.92" />
            <stop offset="28%" stopColor="#7C3AED" stopOpacity="0.72" />
            <stop offset="56%" stopColor="#8B5CF6" stopOpacity="0.42" />
            <stop offset="80%" stopColor="#C4B5FD" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#EDE9FE" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveLeftSheen" x1="0" y1="0" x2="0.95" y2="1">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0.28" />
            <stop offset="40%" stopColor="#8B5CF6" stopOpacity="0.14" />
            <stop offset="74%" stopColor="#818CF8" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="pmWaveRightTop" x1="1" y1="0" x2="0.06" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.92" />
            <stop offset="28%" stopColor="#2563EB" stopOpacity="0.72" />
            <stop offset="56%" stopColor="#3B82F6" stopOpacity="0.42" />
            <stop offset="82%" stopColor="#93C5FD" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#EFF6FF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveRightSoft" x1="1" y1="0" x2="0.05" y2="1">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.44" />
            <stop offset="30%" stopColor="#818CF8" stopOpacity="0.26" />
            <stop offset="60%" stopColor="#60A5FA" stopOpacity="0.12" />
            <stop offset="86%" stopColor="#DBEAFE" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="pmWaveFlowRibbon1" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.14" />
            <stop offset="35%" stopColor="#6366F1" stopOpacity="0.11" />
            <stop offset="72%" stopColor="#60A5FA" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="pmWaveFlowRibbon2" x1="0" y1="0" x2="0.9" y2="0.8">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
            <stop offset="42%" stopColor="#EEF2FF" stopOpacity="0.34" />
            <stop offset="78%" stopColor="#DBEAFE" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="pmWaveCrestLeft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.56" />
            <stop offset="45%" stopColor="#EDE9FE" stopOpacity="0.32" />
            <stop offset="85%" stopColor="#C4B5FD" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveCrestRight" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.56" />
            <stop offset="45%" stopColor="#E0F2FE" stopOpacity="0.32" />
            <stop offset="85%" stopColor="#93C5FD" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveSilkStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#E0E7FF" stopOpacity="0.42" />
            <stop offset="82%" stopColor="#BAE6FD" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g mask="url(#pmWaveBottomFade)">
          {/* Soft feathered corner halos tucked cleanly in the upper edges */}
          <path
            d="M-30,-20 L270,-20 C220,58 175,112 112,188 C62,248 24,296 -30,342 Z"
            fill="#8B5CF6"
            fillOpacity="0.2"
            filter="url(#pmWaveSoftBlur)"
          />
          <path
            d="M1175,-20 L1470,-20 L1470,405 C1408,332 1358,242 1304,162 C1256,92 1218,32 1175,-20 Z"
            fill="#3B82F6"
            fillOpacity="0.2"
            filter="url(#pmWaveSoftBlur)"
          />

          {/* Top-left corner gentle secondary lavender fold */}
          <path
            d="M0,136 C82,118 148,68 232,32 C292,8 342,0 410,0 L0,0 Z"
            fill="url(#pmWaveLeftSheen)"
          />

          {/* Top-left corner primary smooth curved electric-violet wave */}
          <path
            d="M0,0 L268,0 C208,52 198,108 134,168 C78,220 56,282 0,346 Z"
            fill="url(#pmWaveLeftTop)"
          />
          <path
            d="M268,0 C208,52 198,108 134,168 C78,220 56,282 0,346"
            fill="none"
            stroke="url(#pmWaveCrestLeft)"
            strokeWidth="1.35"
          />

          {/* Top-right corner soft luminous veil tucked gracefully behind upper right cards */}
          <path
            d="M915,0 L1440,0 L1440,565 C1356,496 1296,412 1236,312 C1176,214 1146,144 1052,78 C996,38 954,14 915,0 Z"
            fill="url(#pmWaveRightSoft)"
          />
          <path
            d="M915,0 C954,14 996,38 1052,78 C1146,144 1176,214 1236,312 C1296,412 1356,496 1440,565"
            fill="none"
            stroke="url(#pmWaveCrestRight)"
            strokeWidth="1.15"
            opacity="0.72"
          />

          {/* Top-right corner primary smooth curved royal-blue wave */}
          <path
            d="M1178,0 L1440,0 L1440,398 C1372,334 1356,262 1306,192 C1258,124 1232,62 1178,0 Z"
            fill="url(#pmWaveRightTop)"
          />
          <path
            d="M1178,0 C1232,62 1258,124 1306,192 C1356,262 1372,334 1440,398"
            fill="none"
            stroke="url(#pmWaveCrestRight)"
            strokeWidth="1.35"
          />

          {/* Calm, low-profile silk ribbons gliding softly along the bottom horizon */}
          <path
            d="M0,548 C258,504 494,616 792,580 C1058,548 1248,476 1440,524 L1440,840 L0,840 Z"
            fill="url(#pmWaveFlowRibbon1)"
          />
          <path
            d="M0,548 C258,504 494,616 792,580 C1058,548 1248,476 1440,524"
            fill="none"
            stroke="url(#pmWaveSilkStroke)"
            strokeWidth="1.1"
            opacity="0.65"
          />

          <path
            d="M0,612 C284,578 526,672 826,634 C1086,600 1268,542 1440,582 L1440,840 L0,840 Z"
            fill="url(#pmWaveFlowRibbon2)"
          />
        </g>
      </svg>

      {/* Mobile / tablet wave backdrop — cleanly tucked into the top corners with gentle smooth curves */}
      <svg
        viewBox="0 0 430 840"
        preserveAspectRatio="xMidYMin slice"
        className="lg:hidden w-full h-full"
      >
        <defs>
          <filter id="pmWaveSoftBlurM" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="16" />
          </filter>

          <linearGradient id="pmWaveBottomMaskGradM" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="70%" stopColor="white" stopOpacity="1" />
            <stop offset="88%" stopColor="white" stopOpacity="0.45" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id="pmWaveBottomFadeM">
            <rect x="0" y="0" width="430" height="840" fill="url(#pmWaveBottomMaskGradM)" />
          </mask>

          <linearGradient id="pmWaveLeftTopM" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7C12F8" stopOpacity="0.92" />
            <stop offset="34%" stopColor="#7C3AED" stopOpacity="0.68" />
            <stop offset="68%" stopColor="#A78BFA" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#EDE9FE" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveRightTopM" x1="1" y1="0" x2="0.06" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.92" />
            <stop offset="34%" stopColor="#2563EB" stopOpacity="0.68" />
            <stop offset="68%" stopColor="#60A5FA" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#EFF6FF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveRightSoftM" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.38" />
            <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveFlowRibbon1M" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.12" />
            <stop offset="58%" stopColor="#818CF8" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveFlowRibbon2M" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="65%" stopColor="#E0E7FF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pmWaveCrestM" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g mask="url(#pmWaveBottomFadeM)">
          {/* Soft feathered corner halos */}
          <path
            d="M-20,-20 L132,-20 C98,42 74,88 32,142 C8,172 -6,192 -20,210 Z"
            fill="#8B5CF6"
            fillOpacity="0.2"
            filter="url(#pmWaveSoftBlurM)"
          />
          <path
            d="M312,-20 L450,-20 L450,264 C412,208 386,150 360,96 C340,56 326,20 312,-20 Z"
            fill="#3B82F6"
            fillOpacity="0.2"
            filter="url(#pmWaveSoftBlurM)"
          />

          {/* Top-left corner gentle lavender fold */}
          <path
            d="M0,104 C44,82 88,42 146,16 C172,5 194,0 218,0 L0,0 Z"
            fill="#8B5CF6"
            fillOpacity="0.12"
          />
          {/* Top-left corner smooth curved violet wave */}
          <path
            d="M0,0 L128,0 C98,38 92,78 58,122 C30,158 18,184 0,206 Z"
            fill="url(#pmWaveLeftTopM)"
          />
          <path
            d="M128,0 C98,38 92,78 58,122 C30,158 18,184 0,206"
            fill="none"
            stroke="url(#pmWaveCrestM)"
            strokeWidth="1.2"
          />

          {/* Top-right corner soft veil */}
          <path
            d="M254,0 L430,0 L430,382 C384,320 356,244 328,168 C306,108 286,48 254,0 Z"
            fill="url(#pmWaveRightSoftM)"
          />
          {/* Top-right corner smooth curved royal-blue wave */}
          <path
            d="M318,0 L430,0 L430,256 C394,206 384,154 358,104 C338,66 328,32 318,0 Z"
            fill="url(#pmWaveRightTopM)"
          />
          <path
            d="M318,0 C328,32 338,66 358,104 C384,154 394,206 430,256"
            fill="none"
            stroke="url(#pmWaveCrestM)"
            strokeWidth="1.2"
          />

          {/* Calm low-profile silk ribbons */}
          <path
            d="M0,542 C102,504 188,602 288,568 C350,546 394,496 430,524 L430,840 L0,840 Z"
            fill="url(#pmWaveFlowRibbon1M)"
          />
          <path
            d="M0,602 C112,572 198,648 298,618 C356,600 396,560 430,584 L430,840 L0,840 Z"
            fill="url(#pmWaveFlowRibbon2M)"
          />
        </g>
      </svg>

      {/* Refined luminous dot clusters with subtle outward-to-inward size & opacity taper */}
      <div className="hidden lg:grid grid-cols-4 gap-2.5 absolute left-5 top-[120px] items-center justify-items-center">
        {Array.from({ length: 16 }).map((_, i) => {
          const col = i % 4;
          const styleClass =
            col === 0
              ? 'w-1.5 h-1.5 opacity-85'
              : col === 1
                ? 'w-1.5 h-1.5 opacity-62'
                : col === 2
                  ? 'w-[5px] h-[5px] opacity-38'
                  : 'w-1 h-1 opacity-18';
          return (
            <span
              key={`dl1-${i}`}
              className={`rounded-full bg-white shadow-[0_0_10px_rgba(167,139,250,0.85)] ${styleClass}`}
            />
          );
        })}
      </div>
      <div className="hidden lg:grid grid-cols-4 gap-2.5 absolute left-7 top-[420px] items-center justify-items-center">
        {Array.from({ length: 16 }).map((_, i) => {
          const col = i % 4;
          const styleClass =
            col === 0
              ? 'w-1.5 h-1.5 opacity-68'
              : col === 1
                ? 'w-1.5 h-1.5 opacity-48'
                : col === 2
                  ? 'w-[5px] h-[5px] opacity-28'
                  : 'w-1 h-1 opacity-14';
          return (
            <span
              key={`dl2-${i}`}
              className={`rounded-full bg-[#818CF8] shadow-[0_0_8px_rgba(129,140,248,0.45)] ${styleClass}`}
            />
          );
        })}
      </div>
      <div className="hidden lg:grid grid-cols-4 gap-2.5 absolute right-6 top-[92px] items-center justify-items-center">
        {Array.from({ length: 16 }).map((_, i) => {
          const col = i % 4;
          const styleClass =
            col === 3
              ? 'w-1.5 h-1.5 opacity-88'
              : col === 2
                ? 'w-1.5 h-1.5 opacity-64'
                : col === 1
                  ? 'w-[5px] h-[5px] opacity-40'
                  : 'w-1 h-1 opacity-20';
          return (
            <span
              key={`dr1-${i}`}
              className={`rounded-full bg-white shadow-[0_0_10px_rgba(147,197,253,0.9)] ${styleClass}`}
            />
          );
        })}
      </div>
    </div>
  );
}

declare global {
  interface Window {
    __PIXELMART_HOME__?: HomePayload;
  }
}

let cachedHomeData: HomePayload | null = null;
let cachedHomeTime = 0;

function readInitialHomeData(): HomePayload | null {
  if (cachedHomeData) return cachedHomeData;
  if (typeof window !== 'undefined' && window.__PIXELMART_HOME__) {
    cachedHomeData = window.__PIXELMART_HOME__;
    cachedHomeTime = Date.now();
    delete window.__PIXELMART_HOME__;
    return cachedHomeData;
  }
  return null;
}

function HeroPreviewCard({
  tile,
  countLabel,
}: {
  tile: (typeof HERO_PREVIEWS)[number];
  countLabel: string;
}) {
  const Icon = tile.icon;
  return (
    <Link
      to={`/explore?category=${encodeURIComponent(tile.category)}`}
      className={`group block relative p-1.5 rounded-[24px] bg-gradient-to-br ring-1 transition-all duration-200 hover:-translate-y-1.5 ${tile.frameClass} ${tile.shadowClass}`}
    >
      <div className="relative rounded-[18px] overflow-hidden bg-[#1E1B4B]">
        <ProductArtwork src={tile.src} alt={`${tile.label} preview`} priority />

        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-55 group-hover:opacity-95 transition-opacity duration-300 ${tile.sheenClass}`}
          aria-hidden="true"
        />

        <div
          className={`absolute top-3 left-3 w-10 h-10 rounded-[13px] ${tile.badgeClass} text-white flex items-center justify-center shadow-[0_8px_18px_-4px_rgba(15,23,42,0.45)] ring-1 ring-white/45 transition-transform duration-200 group-hover:scale-105`}
          aria-hidden="true"
        >
          <Icon className="w-[18px] h-[18px]" />
        </div>

        {countLabel && (
          <span className="inline-flex items-center gap-1 absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#090B1A]/75 border border-white/30 text-[10px] font-semibold tracking-wide text-white font-mono tabular-nums sm:max-[900px]:bg-white/92 sm:max-[900px]:backdrop-blur-md sm:max-[900px]:border-white/90 sm:max-[900px]:text-[#0F172A] sm:max-[900px]:font-sans sm:max-[900px]:shadow-[0_6px_16px_-6px_rgba(15,23,42,0.22)]">
            <Sparkles className="hidden sm:max-[900px]:inline-block w-3 h-3 text-[#6366F1] shrink-0" aria-hidden="true" />
            <span>{countLabel}</span>
          </span>
        )}

        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t px-4 pt-12 pb-3.5 flex items-end justify-between gap-2 ${tile.scrimClass}`}
        >
          <div className="min-w-0">
            <span className="block font-display text-[16px] font-bold text-white tracking-tight leading-tight truncate">
              {tile.label}
            </span>
            <span className="block text-[11px] font-medium text-white/80 leading-snug mt-0.5 truncate">
              {tile.subtitle}
            </span>
          </div>
          <span
            className={`w-8 h-8 rounded-full border text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.45)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:scale-105 ${tile.arrowClass}`}
          >
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function TabletHeroBannerSlider({ categories }: { categories?: Category[] }) {
  return (
    <MobileAutoSlider
      items={HERO_PREVIEWS}
      getKey={(tile) => tile.category}
      getLabel={(tile) => `View ${tile.label} banner`}
      ariaLabel="banner"
      renderItem={(tile) => {
        const matchedCat = categories?.find((c) => c.id === tile.category);
        const assetCount = matchedCat?.productCount ?? 0;
        const countLabel =
          assetCount > 0 ? `${assetCount} ${assetCount === 1 ? 'asset' : 'assets'}` : '';
        return <HeroPreviewCard tile={tile} countLabel={countLabel} />;
      }}
    />
  );
}

export function HomePage() {
  const { setAiOpen } = useApp();
  const [data, setData] = useState<HomePayload | null>(() => readInitialHomeData());
  const [loading, setLoading] = useState(() => !cachedHomeData);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let active = true;
    const isFresh = retryTick === 0 && cachedHomeData && Date.now() - cachedHomeTime < 60_000;
    if (isFresh) {
      setLoading(false);
      return;
    }
    setLoading(!cachedHomeData);
    setError('');
    apiRequest<HomePayload>('/api/home')
      .then((res) => {
        cachedHomeData = res;
        cachedHomeTime = Date.now();
        if (active) setData(res);
      })
      .catch((err) => {
        if (active && !cachedHomeData) {
          setError(err instanceof Error ? err.message : 'Unable to load storefront.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryTick]);

  return (
    <div className="w-full">
      {/* Seamless Hero Section (renders immediately on Frame 1) */}
      <section className="relative z-20 pt-[86px] pb-6 sm:pt-[92px] sm:pb-6 lg:pt-[102px] lg:pb-20 overflow-x-clip">
        <HeroWaveBackdrop />

        {/* Mobile Hero (<400px) — preserved untouched */}
        <div className="min-[400px]:hidden relative z-10 max-w-7xl mx-auto px-4 space-y-4">
          {/* Promo Hero Banner Card */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-white via-[#F5F3FF] to-[#DFD4FE] border border-white shadow-[0_14px_34px_-12px_rgba(91,33,246,0.22)] min-h-[196px] flex items-stretch">
            {/* Right-side 3D isometric illustration blended smoothly into the card */}
            <img
              src={MOBILE_HERO_ILLUSTRATION}
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-y-0 right-[-12%] w-[72%] h-full object-cover object-center"
            />
            {/* Soft left-to-right readability gradient so typography pops crisply */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/95 via-[46%] to-transparent"
              aria-hidden="true"
            />
            {/* Subtle luminous top diagonal highlight */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/40 via-transparent to-[#7C3AED]/8"
              aria-hidden="true"
            />

            {/* Left typography & CTA */}
            <div className="relative z-10 max-w-[65%] p-4 py-5 flex flex-col justify-center">
              <h1 className="font-display text-[1.35rem] leading-[1.12] font-bold tracking-[-0.03em] text-[#0A0D14]">
                Digital craft built by{' '}
                <span className="pm-gradient-text">independent</span>{' '}
                creators.
              </h1>
              <p className="mt-2 text-[11.5px] leading-[1.45] text-[#434B61]">
                Find high-quality UI kits, templates, source code &amp; icons.
              </p>
              <Link
                to="/explore"
                className="mt-3.5 inline-flex self-start items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#2563EB] via-[#5B21F6] to-[#8B2DF5] text-white text-[11.5px] font-semibold shadow-[0_8px_20px_-6px_rgba(91,33,246,0.5)] whitespace-nowrap active:scale-[0.98] transition-transform"
              >
                <span>Explore All Products</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            {/* Bottom-right stacked badges */}
            <div className="pointer-events-none absolute bottom-3 right-3 z-10 flex flex-col items-end gap-1.5">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#9333EA] border border-white/35 text-white text-[9.5px] font-semibold shadow-[0_6px_14px_-4px_rgba(91,33,246,0.5)] whitespace-nowrap">
                Curated UI Kits
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md border border-white text-[#1E293B] text-[9.5px] font-semibold shadow-[0_4px_12px_-4px_rgba(30,27,75,0.18)] whitespace-nowrap">
                Creative Marketplace
              </span>
            </div>
          </div>

          {/* Full-width Search Bar */}
          <div id="mobile-hero-search" className="w-full">
            <SearchBar
              variant="hero"
              placeholder="Search by product, creator, software, or asset type..."
              mobilePlaceholder="Search UI kits, templates..."
            />
          </div>

          {/* Dual Action Pills below Search Bar */}
          <div className="grid grid-cols-2 gap-3 pt-0.5">
            <Link
              to="/explore"
              className="inline-flex w-full h-11 items-center justify-center gap-2 px-5 rounded-full bg-gradient-to-r from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] shadow-[0_10px_24px_-8px_rgba(91,33,246,0.48)] text-white text-[13.5px] font-semibold whitespace-nowrap active:scale-[0.98] transition-transform"
            >
              <span>Explore</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex w-full h-11 items-center justify-center gap-1.5 px-4 text-[13.5px] font-semibold text-[#0F172A] bg-white border border-[#DCE2F3] rounded-full shadow-[0_8px_20px_-10px_rgba(79,70,229,0.2)] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4 text-[#5B21F6] shrink-0" aria-hidden="true" />
              <span>AI Finder</span>
            </button>
          </div>
        </div>

        {/* Wide-Mobile Hero (400px–639px) — unified card with inline search, dual buttons & 3D illustration */}
        <div className="hidden min-[400px]:block sm:hidden relative z-10 max-w-7xl mx-auto px-4">
          <div className="relative rounded-[24px] bg-gradient-to-br from-white via-[#F5F3FF] to-[#DFD4FE] border border-white shadow-[0_14px_34px_-12px_rgba(91,33,246,0.22)]">
            {/* Clipped background artwork & floating badges (keeps SearchBar dropdown unclipped) */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]" aria-hidden="true">
              <img
                src={MOBILE_HERO_ILLUSTRATION}
                alt=""
                className="select-none absolute inset-y-0 right-[-4%] w-[68%] h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 via-[44%] to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-[#7C3AED]/8" />
              <div className="hidden min-[480px]:flex absolute bottom-3.5 right-3.5 flex-col items-end gap-1.5">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#9333EA] border border-white/35 text-white text-[9.5px] font-semibold shadow-[0_6px_14px_-4px_rgba(91,33,246,0.5)] whitespace-nowrap">
                  Curated UI Kits
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md border border-white text-[#1E293B] text-[9.5px] font-semibold shadow-[0_4px_12px_-4px_rgba(30,27,75,0.18)] whitespace-nowrap">
                  Creative Marketplace
                </span>
              </div>
            </div>

            {/* Foreground content inside the unified card */}
            <div className="relative z-10 p-5 min-[520px]:p-6 flex flex-col items-start">
              <h1 className="font-display text-[1.4rem] min-[500px]:text-[1.68rem] leading-[1.12] font-bold tracking-[-0.03em] text-[#0A0D14]">
                Digital craft built by
                <br />
                <span className="pm-gradient-text">independent</span> creators.
              </h1>
              <p className="mt-2 text-[11.5px] min-[500px]:text-[12.5px] leading-[1.45] text-[#434B61] max-w-[300px] min-[520px]:max-w-[330px]">
                Find high-quality UI kits, templates, source code &amp; icons.
              </p>

              <div className="mt-3.5 w-full max-w-[285px] min-[480px]:max-w-[305px] min-[540px]:max-w-[330px]">
                <SearchBar
                  variant="hero"
                  placeholder="Search UI kits, templates..."
                  mobilePlaceholder="Search UI kits, templates..."
                />
              </div>

              <div className="mt-3 flex items-center gap-2 min-[500px]:gap-2.5">
                <Link
                  to="/explore"
                  className="inline-flex h-9 items-center justify-center gap-1.5 px-3.5 min-[500px]:px-4 rounded-full bg-gradient-to-r from-[#2563EB] via-[#5B21F6] to-[#8B2DF5] text-white text-[11px] min-[500px]:text-[12px] font-semibold shadow-[0_8px_20px_-6px_rgba(91,33,246,0.48)] whitespace-nowrap shrink-0 active:scale-[0.98] transition-transform"
                >
                  <span>Explore All Products</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setAiOpen(true)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 px-3.5 min-[500px]:px-4 text-[11px] min-[500px]:text-[12px] font-semibold text-[#0F172A] bg-white border border-[#DCE2F3] rounded-full shadow-[0_6px_16px_-8px_rgba(79,70,229,0.2)] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#5B21F6] shrink-0" aria-hidden="true" />
                  <span>AI Finder</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop / Tablet Hero (side-by-side on tablet with single auto-sliding banner; 2x2 grid on desktop) */}
        <div className="hidden sm:grid relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 sm:grid-cols-12 gap-6 sm:gap-7 lg:gap-12 sm:items-start lg:items-center">
          {/* Left Column */}
          <div className="relative sm:col-span-7 lg:col-span-6 flex flex-col justify-center items-start text-left p-0">
            <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 lg:px-3.5 lg:py-1.5 rounded-full bg-[#DDD6FE]/85 text-[#4C1D95] text-[11px] lg:text-xs font-semibold tracking-wide sm:max-[900px]:bg-white/80 sm:max-[900px]:backdrop-blur-sm sm:max-[900px]:border sm:max-[900px]:border-[#DDE2F5] sm:max-[900px]:text-[#1E293B] sm:max-[900px]:shadow-[0_4px_12px_-6px_rgba(79,70,229,0.18)]">
              <Zap className="w-3 h-3 lg:w-3.5 lg:h-3.5 fill-current sm:max-[900px]:text-[#5B21F6]" aria-hidden="true" />
              <span>Craft. Create. Sell.</span>
            </div>

            <h1 className="mt-3.5 lg:mt-5 font-display text-[clamp(1.75rem,3.6vw,2.35rem)] lg:text-[clamp(2.4rem,4.5vw,3.9rem)] leading-[1.08] lg:leading-[1.06] font-bold tracking-[-0.03em] text-[#0A0D14] text-balance">
              Digital craft built by{' '}
              <span className="pm-gradient-text">independent</span>{' '}
              <span className="relative inline-block">
                <span>creators.</span>
                <svg
                  viewBox="0 0 210 14"
                  fill="none"
                  aria-hidden="true"
                  className="block absolute left-0 -bottom-2 w-full h-3 pointer-events-none"
                >
                  <defs>
                    <linearGradient id="pmUnderline" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#1D4ED8" />
                      <stop offset="65%" stopColor="#7C3AED" />
                      <stop offset="100%" stopColor="#C084FC" stopOpacity="0.4" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M3 10.5C58 2.5 142 1.5 206 7.5"
                    stroke="url(#pmUnderline)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-3 lg:mt-6 text-[12.5px] md:text-[13.5px] lg:text-[16px] text-[#334155] leading-[1.52] lg:leading-relaxed max-w-[46ch] lg:max-w-[52ch]">
              Discover, purchase, and securely download vetted UI kits, website templates, TypeScript starters, icons, handbooks, and presentation decks.
            </p>

            <div className="mt-4 lg:mt-7 w-full max-w-xl text-left">
              <SearchBar
                variant="hero"
                placeholder="Search by product, creator, software, or asset type..."
              />
            </div>

            <div className="mt-4 lg:mt-6 w-full flex flex-nowrap lg:flex-wrap items-center gap-2 md:gap-2.5 lg:gap-4">
              {/* 640px–900px vibrant gradient Explore Products button */}
              <Link
                to="/explore"
                className="hidden sm:max-[900px]:inline-flex group shrink-0 items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#2563EB] via-[#5B21F6] to-[#8B2DF5] text-white text-[12px] font-semibold shadow-[0_10px_24px_-8px_rgba(91,33,246,0.52)] whitespace-nowrap transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Rocket className="w-3.5 h-3.5 text-white shrink-0" aria-hidden="true" />
                <span>Explore Products</span>
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/15 border border-white/40 text-white transition-transform group-hover:translate-x-0.5 shrink-0">
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </span>
              </Link>

              {/* 901px+ & desktop dark-ring Explore Products button */}
              <Link
                to="/explore"
                className="inline-flex sm:max-[900px]:hidden group shrink-0 pm-cta-dark-ring transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <span className="inline-flex items-center gap-1.5 md:gap-2 lg:gap-3 px-3 md:px-4 lg:px-6 py-2 lg:py-2.5 rounded-full bg-[#090B14] text-white text-[11.5px] md:text-[12.5px] lg:text-sm font-semibold whitespace-nowrap">
                  <Rocket className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#E0E7FF] shrink-0" aria-hidden="true" />
                  <span>Explore Products</span>
                  <span className="inline-flex items-center justify-center w-5 h-5 lg:w-6 lg:h-6 rounded-full bg-[#1E1B4B] border border-[#6366F1]/70 text-[#C4B5FD] transition-transform group-hover:translate-x-0.5 shrink-0">
                    <ArrowRight className="w-3 h-3 lg:w-3.5 lg:h-3.5" aria-hidden="true" />
                  </span>
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setAiOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 lg:gap-2.5 px-3 md:px-4 lg:px-6 py-2 md:py-2.5 lg:py-3 text-[11.5px] md:text-[12.5px] lg:text-sm font-semibold text-[#0F172A] bg-white border-[1.5px] border-[#4F46E5]/70 sm:max-[900px]:bg-white/90 sm:max-[900px]:border sm:max-[900px]:border-[#DCE2F3] sm:max-[900px]:shadow-[0_6px_16px_-8px_rgba(79,70,229,0.18)] rounded-full shadow-[0_8px_20px_-10px_rgba(79,70,229,0.26)] hover:border-[#7C3AED] hover:text-[#5B21F6] transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]"
              >
                <Sparkles className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#4F46E5] shrink-0" aria-hidden="true" />
                <span>AI Product Finder</span>
              </button>
            </div>

            <div className="hidden lg:flex mt-9 flex-wrap items-center gap-x-5 gap-y-2.5">
              {QUICK_CATEGORIES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.category}
                    to={`/explore?category=${encodeURIComponent(item.category)}`}
                    className="group inline-flex items-center gap-2 text-xs font-semibold text-[#1E293B] hover:text-[#5B21F6] transition-colors whitespace-nowrap"
                  >
                    <Icon className={`w-4 h-4 ${item.color} shrink-0`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right Column: Single 3s auto-sliding banner on tablet, 2x2 grid on desktop */}
          <div className="sm:col-span-5 lg:col-span-6 sm:max-[900px]:pt-2">
            <div className="lg:hidden">
              <TabletHeroBannerSlider categories={data?.categories} />
            </div>
            <div className="hidden lg:grid grid-cols-2 gap-5">
              {HERO_PREVIEWS.map((tile) => {
                const matchedCat = data?.categories?.find((c) => c.id === tile.category);
                const assetCount = matchedCat?.productCount ?? 0;
                const countLabel =
                  assetCount > 0 ? `${assetCount} ${assetCount === 1 ? 'asset' : 'assets'}` : '';
                return <HeroPreviewCard key={tile.category} tile={tile} countLabel={countLabel} />;
              })}
            </div>
          </div>

          {/* 640px–900px quick category pill row */}
          <div className="hidden sm:max-[900px]:flex sm:col-span-12 -mt-2 flex-wrap items-center gap-2">
            {QUICK_CATEGORIES.map((item) => (
              <Link
                key={item.category}
                to={`/explore?category=${encodeURIComponent(item.category)}`}
                className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/82 backdrop-blur-sm border border-[#DCE2F3] text-[11px] font-medium text-[#1E293B] shadow-[0_2px_8px_-4px_rgba(30,27,75,0.12)] hover:border-[#A5B4FC] hover:text-[#5B21F6] transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#991B1B] flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setRetryTick((t) => t + 1)}
              className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-[#FECACA] rounded-full text-[#991B1B] hover:bg-[#FEE2E2] transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Featured Products (6 from DB limit — seamless on continuous canvas) */}
      <section className="relative pt-2 pb-14 sm:pt-6 sm:pb-14 sm:max-[900px]:pt-8 sm:max-[900px]:bg-white lg:py-20 overflow-hidden">
        {/* Decorative floating dot grids */}
        <div
          className="hidden xl:grid grid-cols-5 gap-2.5 pointer-events-none absolute left-4 top-24 opacity-65"
          aria-hidden="true"
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <span key={`dfl-${i}`} className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" />
          ))}
        </div>
        <div
          className="hidden xl:grid grid-cols-4 gap-2 pointer-events-none absolute left-3 bottom-16 opacity-55 -rotate-12"
          aria-hidden="true"
        >
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={`dflb-${i}`} className="w-1.5 h-1.5 rounded-full bg-[#60A5FA]" />
          ))}
        </div>

        {/* Floating 3D isometric glass cubes (pure vector, zero CSS filter passes) */}
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="hidden xl:block pointer-events-none absolute left-5 top-[48%] w-12 h-12 -rotate-12"
        >
          <polygon points="32,6 54,18 32,30 10,18" fill="#C4B5FD" />
          <polygon points="10,18 32,30 32,56 10,44" fill="#7C3AED" />
          <polygon points="54,18 32,30 32,56 54,44" fill="#2563EB" />
          <polygon points="32,6 54,18 32,30 10,18" fill="#FFFFFF" fillOpacity="0.35" />
        </svg>

        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute right-[21%] top-12 w-11 h-11 rotate-12 opacity-80"
        >
          <polygon points="32,6 54,18 32,30 10,18" fill="#DDD6FE" />
          <polygon points="10,18 32,30 32,56 10,44" fill="#8B5CF6" />
          <polygon points="54,18 32,30 32,56 54,44" fill="#4F46E5" />
          <polygon points="32,6 54,18 32,30 10,18" fill="#FFFFFF" fillOpacity="0.4" />
        </svg>

        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="hidden xl:block pointer-events-none absolute right-5 top-36 w-11 h-11 -rotate-12"
        >
          <polygon points="32,6 54,18 32,30 10,18" fill="#93C5FD" />
          <polygon points="10,18 32,30 32,56 10,44" fill="#4F46E5" />
          <polygon points="54,18 32,30 32,56 54,44" fill="#2563EB" />
          <polygon points="32,6 54,18 32,30 10,18" fill="#FFFFFF" fillOpacity="0.35" />
        </svg>

        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="hidden xl:block pointer-events-none absolute right-3 bottom-20 w-14 h-14 rotate-[18deg]"
        >
          <polygon points="32,6 54,18 32,30 10,18" fill="#60A5FA" />
          <polygon points="10,18 32,30 32,56 10,44" fill="#6D28D9" />
          <polygon points="54,18 32,30 32,56 54,44" fill="#1D4ED8" />
          <polygon points="32,6 54,18 32,30 10,18" fill="#FFFFFF" fillOpacity="0.3" />
        </svg>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            <div className="relative z-30 flex flex-row items-center sm:items-end justify-between gap-2 sm:gap-4 mb-5 sm:mb-9">
              <div className="min-w-0">
                <div className="hidden min-[901px]:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#5B21F6] to-[#9333EA] text-white text-xs font-semibold shadow-[0_6px_18px_-4px_rgba(91,33,246,0.45)]">
                  <Gem className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Premium Quality Products</span>
                </div>
                <h2 className="mt-0 min-[901px]:mt-3 font-display text-[20px] sm:text-[2.8rem] font-bold tracking-[-0.03em] leading-[1.08] text-[#0A0D14] whitespace-nowrap">
                  Featured{' '}
                  <span className="relative inline-block">
                    <span className="pm-gradient-text">Products</span>
                    <svg
                      viewBox="0 0 220 14"
                      fill="none"
                      aria-hidden="true"
                      className="absolute -left-1 -bottom-1.5 w-[112%] h-3 pointer-events-none"
                    >
                      <defs>
                        <linearGradient id="pmFeatArc" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#6366F1" stopOpacity="0.65" />
                          <stop offset="55%" stopColor="#8B5CF6" stopOpacity="0.7" />
                          <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M2 10C72 1 148 1 218 12"
                        stroke="url(#pmFeatArc)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h2>
                <p className="hidden min-[400px]:block text-[11.5px] sm:text-[15px] text-[#334155] mt-1.5 sm:mt-2.5 line-clamp-1">
                  Six editor-selected digital releases ready for immediate production use.
                </p>
              </div>
              <div className="flex shrink-0 sm:block sm:self-auto">
                <Link
                  to="/explore?featured=true"
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-9 sm:h-auto pl-3 pr-1.5 sm:px-6 sm:py-3 text-[11.5px] sm:text-sm font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] shadow-[0_8px_20px_-6px_rgba(91,33,246,0.48)] sm:bg-none sm:bg-white sm:text-[#0F172A] sm:border sm:border-[#E2E8F0]/95 sm:shadow-[0_8px_20px_-10px_rgba(79,70,229,0.18)] rounded-full hover:-translate-y-0.5 active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  <span>View all featured</span>
                  <span className="w-6 h-6 sm:w-auto sm:h-auto rounded-full bg-white/20 sm:bg-transparent flex items-center justify-center shrink-0">
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white sm:text-[#5B21F6] shrink-0" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </div>
            {loading ? (
              <CardGridSkeleton count={6} />
            ) : (
              <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 gap-6 min-[520px]:gap-4 sm:gap-6">
                {(data?.featured || []).map((product) => (
                  <ProductCard key={product.id} product={product} eager />
                ))}
              </div>
            )}
          </SectionReveal>
        </div>
      </section>

      {/* Trending Products (seamless, no cut stripe) */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14]">
                  Trending <span className="pm-gradient-text">Products</span>
                </h2>
                <p className="text-sm sm:text-[15px] text-[#434B61] mt-1.5">
                  Ranked dynamically by verified cumulative sales across the marketplace.
                </p>
              </div>
              <Link
                to="/explore?sort=popular"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#1E1B4B] bg-white border-[1.5px] border-[#5B21F6]/70 rounded-full hover:bg-[#5B21F6] hover:text-white hover:border-[#5B21F6] transition-all whitespace-nowrap self-start sm:self-auto"
              >
                <span>Explore best sellers</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            {loading ? (
              <CardGridSkeleton count={3} />
            ) : (
              <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 gap-6 min-[520px]:gap-4 sm:gap-6">
                {(data?.trending || []).map((product) => (
                  <ProductCard key={product.id} product={product} eager />
                ))}
              </div>
            )}
          </SectionReveal>
        </div>
      </section>

      {/* Personalized & Preference-Based Discovery */}
      <PersonalizedSection limit={3} />

      {/* Recently Viewed Products (signed-in users) */}
      <RecentlyViewedSection limit={3} />

      {/* Why Choose PixelMart */}
      <section className="py-10 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            {/* Mobile layout matching the frosted pill-badge & gradient icon reference */}
            <div className="sm:hidden">
              <div className="mb-5">
                <h2 className="font-display text-[1.6rem] leading-[1.16] font-bold tracking-[-0.025em] text-[#0A0D14] flex items-center gap-2">
                  <span>Why Choose PixelMart</span>
                  <svg viewBox="0 0 28 28" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
                    <defs>
                      <linearGradient id="pmWhySparkle" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#60A5FA" />
                        <stop offset="55%" stopColor="#7C3AED" />
                        <stop offset="100%" stopColor="#A855F7" />
                      </linearGradient>
                    </defs>
                    <path d="M14 2C14.7 8.4 17.6 11.3 24 12C17.6 12.7 14.7 15.6 14 22C13.3 15.6 10.4 12.7 4 12C10.4 11.3 13.3 8.4 14 2Z" fill="url(#pmWhySparkle)" />
                    <path d="M22.5 17C22.8 19.3 23.7 20.2 26 20.5C23.7 20.8 22.8 21.7 22.5 24C22.2 21.7 21.3 20.8 19 20.5C21.3 20.2 22.2 19.3 22.5 17Z" fill="#93C5FD" />
                  </svg>
                </h2>
                <p className="text-[13px] text-[#334155] mt-2 leading-[1.5]">
                  Built to respect both the craft of independent sellers and the reliability expectations of shipping product teams.
                </p>
              </div>

              <MobileWhyPillarsSlider />
            </div>

            {/* Desktop / Tablet layout — untouched */}
            <div className="hidden sm:block">
              <div className="max-w-2xl mb-10">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14]">
                  Why Choose PixelMart
                </h2>
                <p className="text-sm sm:text-[15px] text-[#434B61] mt-2 leading-relaxed">
                  Built to respect both the craft of independent sellers and the reliability expectations of shipping product teams.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {WHY_PILLARS.map((pillar) => (
                  <div
                    key={pillar.num}
                    className="bg-white border border-[#E3E6F2] rounded-2xl p-6 shadow-[0_8px_22px_-16px_rgba(67,56,202,0.18)] hover:border-[#A5B4FC] hover:-translate-y-0.5 transition-all"
                  >
                    <p className="font-mono text-xs font-bold pm-gradient-text tabular-nums">
                      {pillar.num}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#0A0D14] mt-3">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-[#434B61] mt-2 leading-relaxed">{pillar.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* Recently Added Products (seamless) */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14]">
                  Recently <span className="pm-gradient-text">Added</span>
                </h2>
                <p className="text-sm sm:text-[15px] text-[#434B61] mt-1.5">
                  Freshly approved releases from our studio community.
                </p>
              </div>
              <Link
                to="/explore?sort=recent"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#1E1B4B] bg-white border-[1.5px] border-[#5B21F6]/70 rounded-full hover:bg-[#5B21F6] hover:text-white hover:border-[#5B21F6] transition-all whitespace-nowrap self-start sm:self-auto"
              >
                <span>Browse newest</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            {loading ? (
              <CardGridSkeleton count={3} />
            ) : (
              <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 gap-6 min-[520px]:gap-4 sm:gap-6">
                {(data?.recent || []).map((product) => (
                  <ProductCard key={product.id} product={product} eager />
                ))}
              </div>
            )}
          </SectionReveal>
        </div>
      </section>

      {/* Featured Creators */}
      <section className="py-10 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            {/* Mobile-only layout matching the reference screenshot */}
            <div className="sm:hidden">
              <div className="mb-6">
                <h2 className="font-display text-[26px] leading-[1.15] font-bold tracking-[-0.025em] text-[#0A0D14] flex items-center gap-2">
                  <span>Featured Creators</span>
                  <svg viewBox="0 0 28 28" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
                    <defs>
                      <linearGradient id="pmCreatorsSparkle" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#A78BFA" />
                        <stop offset="55%" stopColor="#818CF8" />
                        <stop offset="100%" stopColor="#6366F1" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M14 2C14.8 8.4 17.6 11.2 24 12C17.6 12.8 14.8 15.6 14 22C13.2 15.6 10.4 12.8 4 12C10.4 11.2 13.2 8.4 14 2Z"
                      fill="url(#pmCreatorsSparkle)"
                    />
                    <path
                      d="M22.2 17.5C22.5 19.6 23.4 20.5 25.5 20.8C23.4 21.1 22.5 22 22.2 24.1C21.9 22 21 21.1 18.9 20.8C21 20.5 21.9 19.6 22.2 17.5Z"
                      fill="#A5B4FC"
                    />
                  </svg>
                </h2>
                <p className="text-[14px] leading-[1.48] text-[#4B5563] mt-2">
                  Independent designers, engineers, and publishers shipping maintainable assets.
                </p>
              </div>
              <MobileFeaturedCreatorsSlider creators={data?.creators || []} />
            </div>

            {/* Desktop / Tablet layout — untouched */}
            <div className="hidden sm:block">
              <div className="max-w-2xl mb-10">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14]">
                  Featured Creators
                </h2>
                <p className="text-sm sm:text-[15px] text-[#434B61] mt-1.5">
                  Independent designers, engineers, and publishers shipping maintainable assets.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {(data?.creators || []).map((creator) => (
                  <Link
                    key={creator.id}
                    to={`/creators/${creator.id}`}
                    className="group bg-white border border-[#E3E6F2] rounded-2xl p-5 flex flex-col h-full shadow-[0_8px_22px_-16px_rgba(67,56,202,0.16)] hover:border-[#7C3AED]/60 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-12px_rgba(91,33,246,0.2)] transition-all"
                  >
                    <div className="flex items-center gap-3.5">
                      <UserAvatar src={creator.photo} name={creator.storeName || creator.name} size="lg" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <h3 className="font-display text-[15px] font-bold text-[#0A0D14] group-hover:text-[#5B21F6] truncate">
                            {creator.storeName || creator.name}
                          </h3>
                          {creator.isVerifiedSeller && (
                            <BadgeCheck className="w-4 h-4 text-[#5B21F6] shrink-0" aria-label="Verified creator" />
                          )}
                        </div>
                        {creator.storeName && creator.name !== creator.storeName && (
                          <p className="text-xs text-[#646D85] truncate">{creator.name}</p>
                        )}
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-[#434B61] leading-relaxed line-clamp-2">
                      {creator.bio}
                    </p>
                    <div className="mt-auto pt-4 flex items-center justify-between text-xs text-[#646D85] border-t border-[#F1F2FA] font-mono tabular-nums">
                      <span>{creator.productCount} published</span>
                      <span>{creator.totalSales} sales</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* How It Works & AI Finder Strip (seamless) */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14]">
                  How It Works
                </h2>
                <p className="text-sm sm:text-[15px] text-[#434B61] mt-1.5">
                  From product discovery to verified private download in three clear steps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#5B21F6] bg-[#EEF0FF] border border-[#C7D2FE] rounded-full hover:bg-[#E0E7FF] transition-colors whitespace-nowrap self-start lg:self-auto"
              >
                <Sparkles className="w-4 h-4" />
                Not sure where to start? Ask AI Finder
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="relative overflow-hidden bg-white border border-[#E3E6F2] rounded-2xl p-6 shadow-[0_8px_22px_-16px_rgba(67,56,202,0.16)]"
                >
                  <div className="h-1 w-14 rounded-full pm-gradient-bg mb-4" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-[#0A0D14]">{item.step}</h3>
                  <p className="text-sm text-[#434B61] mt-2.5 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="py-10 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            {/* Mobile-only slider matching Featured Creators */}
            <div className="sm:hidden">
              <div className="mb-6">
                <h2 className="font-display text-[26px] leading-[1.15] font-bold tracking-[-0.025em] text-[#0A0D14] flex items-center gap-2">
                  <span>Verified Reviews</span>
                  <svg viewBox="0 0 28 28" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
                    <defs>
                      <linearGradient id="pmReviewsSparkle" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#A78BFA" />
                        <stop offset="55%" stopColor="#818CF8" />
                        <stop offset="100%" stopColor="#6366F1" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M14 2C14.8 8.4 17.6 11.2 24 12C17.6 12.8 14.8 15.6 14 22C13.2 15.6 10.4 12.8 4 12C10.4 11.2 13.2 8.4 14 2Z"
                      fill="url(#pmReviewsSparkle)"
                    />
                    <path
                      d="M22.2 17.5C22.5 19.6 23.4 20.5 25.5 20.8C23.4 21.1 22.5 22 22.2 24.1C21.9 22 21 21.1 18.9 20.8C21 20.5 21.9 19.6 22.2 17.5Z"
                      fill="#A5B4FC"
                    />
                  </svg>
                </h2>
                <p className="text-[14px] leading-[1.48] text-[#4B5563] mt-2">
                  Feedback submitted exclusively by verified buyers after completing an order.
                </p>
              </div>
              <MobileReviewsSlider reviews={data?.reviews || []} />
            </div>

            {/* Desktop / Tablet layout — untouched */}
            <div className="hidden sm:block">
              <div className="max-w-2xl mb-10">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14]">
                  Verified Customer Reviews
                </h2>
                <p className="text-sm sm:text-[15px] text-[#434B61] mt-1.5">
                  Feedback submitted exclusively by verified buyers after completing an order.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(data?.reviews || []).map((review) => (
                  <article
                    key={review.id}
                    className="pm-glass-surface rounded-2xl p-6 flex flex-col justify-between hover:border-[#A5B4FC] hover:-translate-y-0.5 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <StarRating value={review.rating} />
                        <span className="text-xs text-[#646D85] font-mono tabular-nums">
                          {review.rating}.0 / 5
                        </span>
                      </div>
                      <p className="mt-4 text-[15px] text-[#0A0D14] leading-relaxed">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-[#E3E6F2]/70 flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-[#0A0D14]">{review.buyerName}</span>
                      <Link
                        to={`/products/${review.productId}`}
                        className="text-[#5B21F6] font-medium hover:underline truncate max-w-[220px]"
                      >
                        {review.productName}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* Become a Seller Floating CTA Card (lets continuous background reach the footer) */}
      <section className="px-4 sm:px-6 lg:px-8 pb-20 pt-4">
        <div className="relative overflow-hidden max-w-7xl mx-auto rounded-3xl bg-[#0A0D18] text-white border border-white/15 shadow-[0_20px_50px_-20px_rgba(79,70,229,0.4)] bg-[radial-gradient(420px_320px_at_0%_0%,rgba(124,58,237,0.45),transparent_70%),radial-gradient(420px_320px_at_100%_100%,rgba(37,99,235,0.45),transparent_70%)]">
          <div className="relative px-7 sm:px-12 py-12 lg:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Publish your work on PixelMart and keep 90% of every sale.
              </h2>
              <p className="mt-3 text-sm sm:text-[15px] text-[#CBD5E1] leading-relaxed">
                Submit your creator store application in minutes. Once approved, upload protected digital assets, track monthly earnings, and publish versioned updates directly to buyers.
              </p>
            </div>
            <Link
              to="/become-a-seller"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold text-white pm-gradient-bg pm-btn-glow rounded-full transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              Become a Seller
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
