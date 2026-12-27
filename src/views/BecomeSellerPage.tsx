import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Compass,
  FileCheck2,
  Headphones,
  HelpCircle,
  Lock,
  Percent,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Upload,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { SellerFaqAccordion, type SellerFaqItem } from '../components/SellerFaqAccordion';
import { LoadingPage } from '../components/StateViews';
import { useApp } from '../context/AppContext';

const SELL_HERO_BANNER = '/src/assets/images/sell_studio_banner_1798318700835.jpg';

/**
 * Approved real seller testimonials sourced from the platform.
 * PixelMart's current 6-collection database does not include an approved
 * testimonials collection, so this stays empty and the Success Stories
 * section remains hidden until real approved stories are provided.
 */
interface SellerSuccessStory {
  id: string;
  sellerName: string;
  storeName: string;
  storeHref: string;
  avatarUrl?: string;
  story: string;
}

const APPROVED_SELLER_STORIES: SellerSuccessStory[] = [];

const BENEFITS = [
  {
    index: '01',
    icon: Percent,
    title: 'Clear 90 / 10 Commission',
    description:
      'Keep 90% of every verified paid sale while PixelMart charges a standard 10% platform commission. No introductory 0% commission offer is currently enabled.',
  },
  {
    index: '02',
    icon: Lock,
    title: 'Instant Digital Delivery',
    description:
      'Your downloadable files (up to 25 MB) stay in private server storage outside the public web root and stream to buyers immediately after payment verification.',
  },
  {
    index: '03',
    icon: Compass,
    title: 'Curated Marketplace Reach',
    description:
      'List assets inside structured categories—UI kits, website templates, source code, graphics, e-books, and presentations—with search, filters, and side-by-side comparison.',
  },
  {
    index: '04',
    icon: Headphones,
    title: 'Seller Support & Review Notes',
    description:
      'Open support tickets directly from your dashboard or use Contact Support. If a submission needs changes, administrators leave specific feedback so you can revise and resubmit.',
  },
  {
    index: '05',
    icon: Tag,
    title: 'Discount Pricing & Versioning',
    description:
      'Set optional product-level discount prices and publish version updates with release notes. Site-wide coupons and featured placements are managed by administrators.',
  },
  {
    index: '06',
    icon: BarChart3,
    title: 'Transparent Earnings & Reports',
    description:
      'Inspect gross sales, the 10% platform fee, and 90% net earnings across 6- and 12-month charts with CSV exports. Refunded orders are excluded automatically.',
  },
];

const STEPS = [
  {
    number: '01',
    icon: Store,
    title: 'Create an account',
    description:
      'Sign up with email or Google. Every new member starts as a buyer—seller permissions are never granted automatically.',
  },
  {
    number: '02',
    icon: FileCheck2,
    title: 'Apply for seller access',
    description:
      'Submit your store name, primary asset specialty, optional portfolio URL, and store description for administrator review.',
  },
  {
    number: '03',
    icon: Upload,
    title: 'Upload products for approval',
    description:
      'Add your digital archive, thumbnails, descriptions, pricing, and initial version. New listings start as Pending for quality checks.',
  },
  {
    number: '04',
    icon: ShieldCheck,
    title: 'Start selling after approval',
    description:
      'Once an administrator approves your listing, it goes live with instant verified delivery and live earnings reporting.',
  },
];

const SELLER_FAQS: SellerFaqItem[] = [
  {
    id: 'become-seller',
    question: 'How do I become a seller?',
    answer:
      'Create or sign in to a PixelMart buyer account, open the Seller Application page, and submit your store name, primary specialty, optional portfolio link, and store description. Every application starts as Pending and is reviewed by an administrator—buyer accounts are never upgraded automatically. If declined, you will see the reason and can revise and resubmit.',
  },
  {
    id: 'digital-products',
    question: 'What digital products can I sell?',
    answer:
      'PixelMart supports original digital assets across six curated areas: UI kits and design systems, website templates, source code and starter kits, graphics and icons, e-books and guides, and presentations or branding packs. Private file uploads support archives and documents up to 25 MB (for example ZIP, PDF, FIG, SVG, or PPTX), and you must own the rights to everything you publish.',
  },
  {
    id: 'commission',
    question: 'How much commission does PixelMart charge?',
    answer:
      'PixelMart retains a standard 10% platform commission on every verified paid order, and 90% is recorded as your seller net earnings. There is currently no introductory 0% commission promotion active in platform settings. The commission covers private asset hosting, payment verification, and catalog moderation.',
  },
  {
    id: 'payouts',
    question: 'When and how do I receive payouts?',
    answer:
      'PixelMart tracks verified paid orders, gross sales, the 10% platform fee, and your 90% net earnings in real time inside the Seller Dashboard and downloadable CSV reports (refunded orders are excluded automatically). Automated payout schedules and self-service withdrawal settings are not yet built into the platform, so contact Support to coordinate payout settlement.',
  },
  {
    id: 'product-approval',
    question: 'How does product approval work?',
    answer:
      'Every newly submitted product starts in Pending status and becomes visible on the marketplace only after an administrator reviews and approves it. If an item is rejected, the dashboard displays the admin reason so you can edit and resubmit. For buyer safety, updating an approved product’s title, category, or downloadable file—or restoring an archived item—returns it to Pending for re-approval.',
  },
];

export function BecomeSellerPage() {
  const { user, authLoading } = useApp();

  if (authLoading) return <LoadingPage />;

  const isGuest = !user;
  const isSeller = user?.role === 'seller';
  const isAdmin = user?.role === 'admin';
  const applicationStatus = user?.role === 'buyer' ? user?.sellerApplication?.status : undefined;
  const isPending = applicationStatus === 'pending';
  const isRejected = applicationStatus === 'rejected';

  const guestLoginState = {
    from: '/seller-join',
    notice: 'Please sign in first to start selling on PixelMart.',
  };

  const handleGuestStartSelling = () => {
    if (isGuest) {
      toast.info('Please log in first to start selling on PixelMart.');
    }
  };

  const heroPrimaryCta = isSeller
    ? { to: '/dashboard/seller', label: 'Open Seller Dashboard', state: undefined }
    : isAdmin
      ? { to: '/dashboard/admin/sellers', label: 'Review Seller Applications', state: undefined }
      : isPending
        ? { to: '/seller-join', label: 'Check Application Status', state: undefined }
        : isRejected
          ? { to: '/seller-join', label: 'Revise & Resubmit', state: undefined }
          : isGuest
            ? { to: '/login', label: 'Start Selling', state: guestLoginState }
            : { to: '/seller-join', label: 'Start Selling', state: undefined };

  const finalPrimaryCta = isSeller
    ? { to: '/dashboard/seller', label: 'Open Seller Dashboard', state: undefined }
    : isAdmin
      ? { to: '/dashboard/admin/sellers', label: 'Review Seller Applications', state: undefined }
      : isPending
        ? { to: '/seller-join', label: 'Check Application Status', state: undefined }
        : isGuest
          ? { to: '/login', label: 'Apply as a Seller', state: guestLoginState }
          : { to: '/seller-join', label: 'Apply as a Seller', state: undefined };

  const supportTicketTarget = isSeller
    ? { to: '/dashboard/seller/support', label: 'Open Seller Support', state: undefined }
    : isAdmin
      ? { to: '/dashboard/admin/support', label: 'Open Support Queue', state: undefined }
      : user
        ? { to: '/dashboard/buyer/support', label: 'Open Support Tickets', state: undefined }
        : {
            to: '/login',
            label: 'Sign In for Support Tickets',
            state: {
              from: '/dashboard/buyer/support',
              notice: 'Please sign in first to view or submit support tickets.',
            },
          };

  const verifiedProgramTarget = isSeller
    ? { to: '/dashboard/seller/profile', label: 'Apply for Verification', state: undefined }
    : isAdmin
      ? { to: '/dashboard/admin/sellers', label: 'Manage Verifications', state: undefined }
      : isGuest
        ? { to: '/login', label: 'Join as a Seller First', state: guestLoginState }
        : { to: '/seller-join', label: 'Join as a Seller First', state: undefined };

  const scrollToHowItWorks = () => {
    const target = document.getElementById('how-it-works');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div>
      {/* 1. Full-Bleed Edge-to-Edge Hero Banner — Headline Left, Larger Start Selling CTA Right */}
      <section className="relative w-full overflow-hidden bg-[#090C24] text-white">
        <img
          src={SELL_HERO_BANNER}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Layered readability scrim keeping center aurora art glowing while ensuring crisp text contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070A1F]/88 via-[#0F1338]/48 to-[#090D2A]/82"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070A1F]/70 via-transparent to-[#070A1F]/45"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-[108px] pb-16 sm:pt-[124px] sm:pb-20 lg:pt-[118px] lg:pb-16 min-h-[100dvh] flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Side: Headline, Description & Key Platform Numbers */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-4">
                <h1 className="font-display text-[clamp(2.35rem,4.6vw,4rem)] font-bold tracking-[-0.035em] text-white leading-[1.04] drop-shadow-[0_6px_28px_rgba(7,10,31,0.45)]">
                  Sell Digital Products on{' '}
                  <span className="bg-gradient-to-r from-[#C4B5FD] via-[#A78BFA] to-[#60A5FA] bg-clip-text text-transparent">
                    PixelMart
                  </span>
                </h1>
                <p className="text-[16px] sm:text-[17.5px] text-white/85 leading-[1.64] max-w-[52ch]">
                  Built for independent creators, developers, and designers. Publish UI kits, website templates, source code, graphics, e-books, and presentations with protected delivery and transparent earnings.
                </p>
              </div>

              <dl className="pt-5 border-t border-white/18 grid grid-cols-3 gap-4 sm:gap-8 max-w-[500px]">
                <div>
                  <dt className="text-[12px] sm:text-[13px] text-white/65">Creator Share</dt>
                  <dd className="font-display text-[24px] sm:text-[28px] font-bold text-white tabular-nums mt-0.5 leading-none">
                    90%
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] sm:text-[13px] text-white/65">Platform Fee</dt>
                  <dd className="font-display text-[24px] sm:text-[28px] font-bold text-white tabular-nums mt-0.5 leading-none">
                    10%
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] sm:text-[13px] text-white/65">Max File Size</dt>
                  <dd className="font-display text-[24px] sm:text-[28px] font-bold text-white tabular-nums mt-0.5 leading-none">
                    25 MB
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right Side: Larger, Prominent Start Selling Action Panel */}
            <div className="lg:col-span-5 flex lg:justify-end">
              <div className="w-full max-w-[400px] rounded-[28px] bg-white/11 backdrop-blur-xl border border-white/25 p-6 sm:p-8 shadow-[0_28px_72px_-20px_rgba(4,6,22,0.75)] space-y-4">
                <div className="space-y-1.5">
                  <p className="font-display text-[20px] sm:text-[22px] font-bold text-white leading-snug">
                    {isSeller
                      ? 'Your studio is live'
                      : isAdmin
                        ? 'Admin seller queue'
                        : isPending
                          ? 'Application under review'
                          : isRejected
                            ? 'Update your application'
                            : 'Launch your creator store'}
                  </p>
                  <p className="text-[13.5px] sm:text-[14px] text-white/80 leading-relaxed">
                    {isSeller
                      ? 'Manage products, releases, and verified earnings reports inside your dashboard.'
                      : isAdmin
                        ? 'Review pending seller applications and verification requests.'
                        : isPending
                          ? 'An administrator is reviewing your store details. Check back for status updates.'
                          : isRejected
                            ? 'Review the admin feedback and resubmit your store details when ready.'
                            : 'Apply with your PixelMart account. Approved creators keep 90% of every verified order.'}
                  </p>
                </div>

                <Link
                  to={heroPrimaryCta.to}
                  state={heroPrimaryCta.state}
                  onClick={handleGuestStartSelling}
                  className="w-full min-h-[58px] sm:min-h-[62px] px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#6366F1] to-[#2563EB] text-white text-[16.5px] sm:text-[17.5px] font-bold tracking-[-0.01em] shadow-[0_18px_38px_-10px_rgba(99,102,241,0.75),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 transition-all inline-flex items-center justify-center gap-2.5 whitespace-nowrap"
                >
                  <Store className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{heroPrimaryCta.label}</span>
                  <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                </Link>

                <a
                  href="#how-it-works"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToHowItWorks();
                  }}
                  className="w-full h-12 px-5 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/25 text-white text-[14.5px] font-semibold transition-colors inline-flex items-center justify-center whitespace-nowrap"
                >
                  How It Works
                </a>

                {isGuest && (
                  <p className="pt-1 text-center text-[13px] text-white/75">
                    <Link
                      to="/login"
                      state={{ from: '/seller-join' }}
                      className="font-semibold text-white hover:text-[#C4B5FD] underline underline-offset-4"
                    >
                      Sign in
                    </Link>
                    {' · '}
                    <Link
                      to="/register"
                      state={{ from: '/seller-join' }}
                      className="font-semibold text-white hover:text-[#C4B5FD] underline underline-offset-4"
                    >
                      Create account
                    </Link>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. New Seller Benefits — Clean Architectural Hairline Grid */}
      <section
        aria-labelledby="seller-benefits-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="max-w-2xl">
            <h2
              id="seller-benefits-heading"
              className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.028em] text-[#0A0D14] leading-[1.1]"
            >
              Built for transparent creator commerce
            </h2>
            <p className="mt-3 text-[15.5px] text-[#434B61] leading-relaxed">
              Every benefit below reflects what PixelMart actually supports today—clear commission, private file delivery, and straightforward reporting.
            </p>
          </div>
          <Link
            to={heroPrimaryCta.to}
            state={heroPrimaryCta.state}
            onClick={handleGuestStartSelling}
            className="hidden md:inline-flex items-center justify-center gap-2 h-13 px-7 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] text-white text-[15px] font-bold shadow-[0_14px_30px_-10px_rgba(91,33,246,0.5)] hover:brightness-105 hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0"
          >
            <span>{heroPrimaryCta.label}</span>
            <ArrowRight className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-[28px] bg-white border border-[#E3E6F2] shadow-[0_24px_60px_-34px_rgba(67,56,202,0.22)] overflow-hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((benefit, idx) => {
            const Icon = benefit.icon;
            return (
              <article
                key={benefit.title}
                className={`p-7 sm:p-8 flex flex-col hover:bg-[#FAF9FF] transition-colors border-b border-[#ECEFF8] ${
                  idx % 2 === 0 ? 'md:border-r' : 'md:border-r-0'
                } ${
                  idx % 3 !== 2 ? 'lg:border-r' : 'lg:border-r-0'
                } ${idx >= 3 ? 'lg:border-b-0' : ''} ${idx === 5 ? 'border-b-0' : ''}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#F4F1FF] border border-[#E5DFFF] text-[#5B21F6] flex items-center justify-center shrink-0">
                    <Icon className="w-5.5 h-5.5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-[12px] font-semibold text-[#94A3B8]">
                    {benefit.index}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-[19px] font-semibold text-[#0A0D14] leading-snug">
                  {benefit.title}
                </h3>
                <p className="mt-2.5 text-[14.5px] text-[#434B61] leading-[1.64]">
                  {benefit.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Steps to Start Selling — Full-Bleed Deep-Indigo Band */}
      <section
        id="how-it-works"
        aria-labelledby="steps-heading"
        className="scroll-mt-24 relative w-full overflow-hidden bg-gradient-to-br from-[#0A0D24] via-[#1B174E] to-[#11245E] text-white py-16 sm:py-22"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-[-8%] w-[420px] h-[420px] rounded-full bg-[#7C3AED]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-[-6%] w-[380px] h-[380px] rounded-full bg-[#2563EB]/25 blur-3xl"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-14">
            <div className="max-w-2xl">
              <h2
                id="steps-heading"
                className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.028em] text-white leading-[1.1]"
              >
                Steps to start selling
              </h2>
              <p className="mt-3 text-[15.5px] text-white/78 leading-relaxed">
                Seller onboarding follows a moderated four-step workflow to protect buyers and keep catalog standards consistent.
              </p>
            </div>
            <Link
              to={heroPrimaryCta.to}
              state={heroPrimaryCta.state}
              onClick={handleGuestStartSelling}
              className="inline-flex items-center justify-center gap-2.5 h-13 sm:h-14 px-8 rounded-full bg-white text-[#1E1B4B] text-[15.5px] font-bold shadow-[0_14px_34px_-10px_rgba(0,0,0,0.45)] hover:bg-[#F3EFFF] hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <span>{heroPrimaryCta.label}</span>
              <ArrowRight className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <ol className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-6 relative">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isLast = index === STEPS.length - 1;
              return (
                <li key={step.number} className="relative flex lg:flex-col gap-5">
                  {!isLast && (
                    <>
                      <span
                        aria-hidden="true"
                        className="lg:hidden absolute left-[25px] top-[56px] bottom-[-24px] w-px bg-white/20"
                      />
                      <span
                        aria-hidden="true"
                        className="hidden lg:block absolute top-[26px] left-[66px] right-[-16px] h-px bg-gradient-to-r from-[#A78BFA]/70 to-white/15"
                      />
                    </>
                  )}

                  <div className="relative z-10 w-[52px] h-[52px] rounded-2xl bg-white/12 border border-white/25 text-[#C4B5FD] shadow-[0_12px_28px_-10px_rgba(124,58,237,0.65)] flex items-center justify-center shrink-0">
                    <Icon className="w-5.5 h-5.5" aria-hidden="true" />
                  </div>

                  <div className="min-w-0">
                    <p className="font-mono text-[12px] font-semibold tracking-widest text-[#93C5FD]">
                      STEP {step.number}
                    </p>
                    <h3 className="mt-1.5 font-display text-[19px] font-semibold text-white leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[14.5px] text-white/75 leading-[1.64]">
                      {step.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 4. Seller Success Stories — hidden completely when no approved real stories exist */}
      {APPROVED_SELLER_STORIES.length > 0 && (
        <section
          aria-labelledby="stories-heading"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
        >
          <div className="max-w-2xl mb-10">
            <h2
              id="stories-heading"
              className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold tracking-[-0.025em] text-[#0A0D14]"
            >
              Seller success stories
            </h2>
          </div>
          <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory">
            {APPROVED_SELLER_STORIES.map((story) => (
              <article
                key={story.id}
                className="min-w-[290px] sm:min-w-[360px] snap-start rounded-[24px] bg-white border border-[#E3E6F2] p-6 space-y-4"
              >
                <p className="text-[14.5px] text-[#434B61] leading-relaxed">{story.story}</p>
                <div className="flex items-center gap-3 pt-3 border-t border-[#ECEFF8]">
                  {story.avatarUrl && (
                    <img
                      src={story.avatarUrl}
                      alt={story.sellerName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0A0D14] truncate">
                      {story.sellerName}
                    </p>
                    <Link
                      to={story.storeHref}
                      className="text-xs font-medium text-[#5B21F6] hover:underline truncate block"
                    >
                      {story.storeName}
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 5. Seller Programs — Top-Accented Editorial Strip */}
      <section
        aria-labelledby="programs-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22"
      >
        <div className="max-w-2xl mb-10 sm:mb-12">
          <h2
            id="programs-heading"
            className="font-display text-[clamp(1.85rem,3.2vw,2.5rem)] font-bold tracking-[-0.028em] text-[#0A0D14]"
          >
            Seller programs
          </h2>
          <p className="mt-2.5 text-[15.5px] text-[#434B61] leading-relaxed">
            Explore what is live today and which creator programs are still planned.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="rounded-[24px] bg-white border border-[#E3E6F2] border-t-[4px] border-t-[#5B21F6] p-7 flex flex-col shadow-[0_18px_40px_-28px_rgba(67,56,202,0.22)]">
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-[12px] font-semibold text-[#4338CA]">Admin curated</span>
            </div>
            <h3 className="mt-5 font-display text-[20px] font-semibold text-[#0A0D14]">
              Featured Seller Program
            </h3>
            <p className="mt-2.5 text-[14.5px] text-[#434B61] leading-[1.64] flex-1">
              Administrators select standout approved listings to appear in Featured placements on the homepage and Explore catalog. Paid self-service promotion is not offered.
            </p>
            <div className="mt-6 pt-4 border-t border-[#ECEFF8]">
              <Link
                to="/explore?featured=true"
                className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#5B21F6] hover:text-[#2563EB] transition-colors"
              >
                <span>Browse Featured Listings</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <article className="rounded-[24px] bg-white border border-[#E3E6F2] border-t-[4px] border-t-[#059669] p-7 flex flex-col shadow-[0_18px_40px_-28px_rgba(5,150,105,0.2)]">
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <BadgeCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-[12px] font-semibold text-[#047857]">Available</span>
            </div>
            <h3 className="mt-5 font-display text-[20px] font-semibold text-[#0A0D14]">
              Verified Seller Program
            </h3>
            <p className="mt-2.5 text-[14.5px] text-[#434B61] leading-[1.64] flex-1">
              Approved sellers can submit their official studio website and background in Seller Profile to request a Verified Seller badge across their store, dashboard, and listings.
            </p>
            <div className="mt-6 pt-4 border-t border-[#ECEFF8]">
              <Link
                to={verifiedProgramTarget.to}
                state={verifiedProgramTarget.state}
                onClick={handleGuestStartSelling}
                className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#047857] hover:text-[#065F46] transition-colors"
              >
                <span>{verifiedProgramTarget.label}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <article className="rounded-[24px] bg-[#F8F9FD] border border-dashed border-[#CBD5E1] p-7 flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white border border-[#E2E8F0] text-[#64748B] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-[12px] font-semibold text-[#64748B]">Unavailable</span>
            </div>
            <h3 className="mt-5 font-display text-[20px] font-semibold text-[#0A0D14]">
              Seller Learning Center
            </h3>
            <p className="mt-2.5 text-[14.5px] text-[#525B76] leading-[1.64] flex-1">
              A dedicated library of seller courses and video training is not yet available on PixelMart. In the meantime, review our onboarding guidance and FAQ below.
            </p>
            <div className="mt-6 pt-4 border-t border-[#E2E8F0]">
              <span className="text-[14px] font-medium text-[#64748B]">
                Planned — not yet launched
              </span>
            </div>
          </article>
        </div>
      </section>

      {/* 6. Seller Support & Onboarding Guidance — Asymmetric Split */}
      <section
        aria-labelledby="support-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-22"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2
                id="support-heading"
                className="font-display text-[clamp(1.85rem,3vw,2.45rem)] font-bold tracking-[-0.028em] text-[#0A0D14]"
              >
                Onboarding guidance &amp; policies
              </h2>
              <p className="mt-2.5 text-[15.5px] text-[#434B61] leading-relaxed max-w-[54ch]">
                What you need to know before publishing files, confirming licensing rights, and reviewing earnings records.
              </p>
            </div>

            <div className="divide-y divide-[#DFE4F2] border-y border-[#DFE4F2]">
              <div className="py-5 flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#F4F1FF] text-[#5B21F6] flex items-center justify-center shrink-0 mt-0.5">
                  <Upload className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-[17.5px] font-semibold text-[#0A0D14]">
                    Product listing
                  </h3>
                  <p className="mt-1.5 text-[14.5px] text-[#434B61] leading-[1.64]">
                    Include a concise summary (15–260 characters), detailed documentation (40+ characters), preview imagery, version number, and your private downloadable file (max 25 MB).
                  </p>
                </div>
              </div>

              <div className="py-5 flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#F4F1FF] text-[#5B21F6] flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-[17.5px] font-semibold text-[#0A0D14]">
                    Licensing
                  </h3>
                  <p className="mt-1.5 text-[14.5px] text-[#434B61] leading-[1.64]">
                    Upload only work you own or are licensed to distribute. Buyers receive a non-exclusive standard commercial license for end-products; standalone reselling is prohibited.
                  </p>
                </div>
              </div>

              <div className="py-5 flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#F4F1FF] text-[#5B21F6] flex items-center justify-center shrink-0 mt-0.5">
                  <Wallet className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-[17.5px] font-semibold text-[#0A0D14]">
                    Payouts &amp; reporting
                  </h3>
                  <p className="mt-1.5 text-[14.5px] text-[#434B61] leading-[1.64]">
                    Your Seller Dashboard tracks verified sales, the 10% platform fee, and 90% net earnings with CSV export. Contact Support for payout coordination while automated scheduling is unavailable.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-5 rounded-[28px] bg-white border border-[#E3E6F2] p-7 sm:p-8 shadow-[0_22px_54px_-28px_rgba(67,56,202,0.22)] space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] text-[#5B21F6] flex items-center justify-center">
              <Headphones className="w-5.5 h-5.5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-[21px] font-bold text-[#0A0D14]">
                Need help getting started?
              </h3>
              <p className="mt-2 text-[14.5px] text-[#434B61] leading-relaxed">
                Reach PixelMart support for questions about seller applications, product moderation, licensing, or earnings settlement.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <Link
                to="/contact"
                className="w-full h-12 px-5 rounded-xl bg-[#0A0D14] text-white text-[14.5px] font-semibold hover:bg-[#5B21F6] transition-colors inline-flex items-center justify-center gap-2"
              >
                <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Contact Support</span>
              </Link>
              <Link
                to={supportTicketTarget.to}
                state={supportTicketTarget.state}
                className="w-full h-12 px-5 rounded-xl bg-[#F8F9FD] border border-[#D4DAE8] text-[#0F172A] text-[14.5px] font-semibold hover:border-[#5B21F6]/50 hover:text-[#5B21F6] transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>{supportTicketTarget.label}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            <div className="pt-4 border-t border-[#ECEFF8] flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] font-medium text-[#525B76]">
              <Link to="/terms" className="hover:text-[#5B21F6] hover:underline">
                Terms &amp; Conditions
              </Link>
              <Link to="/privacy" className="hover:text-[#5B21F6] hover:underline">
                Privacy Policy
              </Link>
              <Link to="/about" className="hover:text-[#5B21F6] hover:underline">
                About
              </Link>
            </div>
            <p className="text-[13px] font-mono text-[#646D85]">support@pixelmart.io</p>
          </aside>
        </div>
      </section>

      {/* 7. FAQ Accordion — Split Editorial Layout */}
      <section
        aria-labelledby="faq-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-3">
            <h2
              id="faq-heading"
              className="font-display text-[clamp(1.85rem,3vw,2.45rem)] font-bold tracking-[-0.028em] text-[#0A0D14] leading-[1.12]"
            >
              Frequently asked questions
            </h2>
            <p className="text-[15px] text-[#434B61] leading-relaxed">
              Straight answers grounded in current PixelMart policies and moderation workflows.
            </p>
          </div>
          <div className="lg:col-span-8">
            <SellerFaqAccordion items={SELLER_FAQS} defaultOpenId="become-seller" />
          </div>
        </div>
      </section>

      {/* 8. Full-Bleed Final CTA Banner — Heading Left, Larger Apply Button Right */}
      <section
        aria-labelledby="final-cta-heading"
        className="relative w-full overflow-hidden bg-gradient-to-r from-[#5B21F6] via-[#4F46E5] to-[#1D4ED8] text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full bg-white/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-[8%] w-96 h-96 rounded-full bg-[#38BDF8]/25 blur-3xl"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <h2
                id="final-cta-heading"
                className="font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-[-0.032em] leading-[1.08]"
              >
                Ready to start selling?
              </h2>
              <p className="text-[15.5px] sm:text-[17px] text-white/88 leading-relaxed max-w-[54ch]">
                {isSeller
                  ? 'Your creator studio is already approved. Manage your listings, versions, and verified earnings reports inside your Seller Dashboard.'
                  : isPending
                    ? 'Your seller application is waiting for administrator review. Check your status anytime on the application page.'
                    : 'Submit your seller application for review. Once approved, upload your digital products and keep 90% of every verified order.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:items-center gap-3.5 shrink-0">
              <Link
                to="/explore"
                className="inline-flex items-center justify-center h-13 sm:h-14 px-6 rounded-2xl border border-white/38 text-white text-[15px] font-semibold hover:bg-white/12 transition-colors whitespace-nowrap"
              >
                Explore Marketplace
              </Link>
              <Link
                to={finalPrimaryCta.to}
                state={finalPrimaryCta.state}
                onClick={handleGuestStartSelling}
                className="inline-flex items-center justify-center gap-2.5 h-14 sm:h-[62px] px-9 sm:px-11 rounded-2xl bg-white text-[#4338CA] text-[16.5px] sm:text-[17.5px] font-bold shadow-[0_18px_40px_-10px_rgba(10,13,36,0.45)] hover:bg-[#F5F3FF] hover:-translate-y-0.5 active:translate-y-0 transition-all whitespace-nowrap"
              >
                <Store className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{finalPrimaryCta.label}</span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
