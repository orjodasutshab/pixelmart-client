import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Store,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthShowcaseShell } from '../components/AuthShowcaseShell';
import { BrandMark } from '../components/BrandMark';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { LoadingPage } from '../components/StateViews';
import { StatusText } from '../components/StatusText';
import { useApp } from '../context/AppContext';
import { apiRequest, formatDate } from '../lib/api';
import type { PublicUser } from '../types';

export function SellerJoinPage() {
  const { user, authLoading, setSession, refreshAuth } = useApp();
  const navigate = useNavigate();

  // Guest Seller Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Buyer Seller Application state
  const app = user?.sellerApplication || null;
  const [storeName, setStoreName] = useState(app?.storeName || '');
  const [specialty, setSpecialty] = useState(app?.specialty || 'UI Kits & Design Systems');
  const [portfolioUrl, setPortfolioUrl] = useState(app?.portfolioUrl || '');
  const [storeDescription, setStoreDescription] = useState(app?.storeDescription || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!app) return;
    setStoreName((prev) => prev || app.storeName || '');
    setSpecialty((prev) => prev || app.specialty || 'UI Kits & Design Systems');
    setPortfolioUrl((prev) => prev || app.portfolioUrl || '');
    setStoreDescription((prev) => prev || app.storeDescription || '');
  }, [app]);

  if (authLoading) return <LoadingPage />;

  const handleSellerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      setSession(res.user, res.token);
      toast.success(`Welcome back, ${res.user.name}.`);
      if (res.user.role === 'seller') {
        navigate('/dashboard/seller', { replace: true });
      } else if (res.user.role === 'admin') {
        navigate('/dashboard/admin/sellers', { replace: true });
      }
      // Buyers stay on /seller-join to immediately complete their Seller Application.
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setLoginError(msg);
      toast.error(msg);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleApplicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/seller-applications', {
        method: 'POST',
        body: {
          storeName: storeName.trim(),
          specialty: specialty.trim(),
          portfolioUrl: portfolioUrl.trim(),
          storeDescription: storeDescription.trim(),
        },
      });
      await refreshAuth();
      toast.success('Seller application submitted for Admin review.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShowcaseShell
      variant="seller"
      cardClassName="max-w-full md:max-w-[464px]"
      desktopCardClassName="lg:max-w-[478px]"
      cardPaddingClassName="p-5 sm:p-6 lg:p-7"
    >
      <div className="mb-3">
        <Link
          to="/become-a-seller"
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#525B76] hover:text-[#5B21F6] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Sell on PixelMart</span>
        </Link>
      </div>

      {!user ? (
        /* Guest — Seller Sign-In Card */
        <div>
          <div className="flex justify-center">
            <BrandMark />
          </div>

          <h2 className="mt-3 text-center font-display text-[1.52rem] sm:text-[1.66rem] leading-[1.14] font-bold tracking-[-0.025em] text-[#0A0D14]">
            Join as a Seller
          </h2>
          <p className="mt-1.5 text-center text-[12.5px] sm:text-[13px] text-[#525B76] leading-snug max-w-[34ch] mx-auto">
            Sign in to open your Creator Studio or submit your Seller Application.
          </p>

          {loginError && (
            <div className="mt-3.5 p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[12.5px] text-[#991B1B]">
              {loginError}
            </div>
          )}

          <div className="mt-4">
            <GoogleSignInButton
              intended="/seller-join"
              onError={setLoginError}
              className="w-full h-11 px-4 text-[13.5px] font-semibold text-[#0F172A] bg-white border border-[#D8DEED] rounded-xl shadow-[0_2px_10px_-6px_rgba(15,23,42,0.12)] hover:bg-[#F8F9FE] hover:border-[#BCC6E0] active:scale-[0.99] disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2.5"
            />
          </div>

          <div className="my-3.5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E4E8F2]" />
            <span className="text-[11.5px] font-medium text-[#525B76] whitespace-nowrap">
              or sign in with email
            </span>
            <div className="h-px flex-1 bg-[#E4E8F2]" />
          </div>

          <form onSubmit={handleSellerLogin} className="space-y-3.5">
            <div>
              <label
                htmlFor="seller-login-email"
                className="block text-[12.5px] font-semibold text-[#0F172A] mb-1"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[16px] h-[16px] text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="seller-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl pl-10 pr-4 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="seller-login-password"
                className="block text-[12.5px] font-semibold text-[#0F172A] mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[16px] h-[16px] text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="seller-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl pl-10 pr-11 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#EEF2FF] transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-[16px] h-[16px]" />
                  ) : (
                    <Eye className="w-[16px] h-[16px]" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="mt-1.5 w-full h-11 px-5 inline-flex items-center justify-center gap-2 text-[14px] font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] rounded-xl shadow-[0_14px_30px_-10px_rgba(91,33,246,0.58)] hover:brightness-105 hover:-translate-y-[1px] active:translate-y-0 disabled:opacity-60 transition-all"
            >
              <span>{loggingIn ? 'Signing in...' : 'Sign In to Continue'}</span>
              {!loggingIn && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
            </button>
          </form>

          <p className="mt-4 text-center text-[12.5px] text-[#434B61]">
            New to PixelMart?{' '}
            <Link
              to="/register"
              state={{ from: '/seller-join' }}
              className="font-semibold text-[#5B21F6] hover:text-[#2563EB] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      ) : user.role === 'seller' ? (
        /* Approved Seller State */
        <div className="space-y-4 py-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#15803D]">
            <BadgeCheck
              className="w-4.5 h-4.5 text-[#16A34A] fill-[#DCFCE7] shrink-0"
              aria-hidden="true"
            />
            <span>Approved Seller</span>
          </span>
          <h2 className="font-display text-[1.55rem] leading-[1.15] font-bold tracking-[-0.025em] text-[#0A0D14]">
            Your creator studio is active
          </h2>
          <p className="text-[13.5px] text-[#434B61] leading-relaxed">
            Store: <strong className="text-[#0A0D14]">{user.storeName || user.name}</strong>. Open your Seller Dashboard to publish digital products and monitor sales.
          </p>
          <Link
            to="/dashboard/seller"
            className="mt-2 inline-flex w-full h-11 items-center justify-center gap-2 px-5 text-[14px] font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] rounded-xl shadow-[0_14px_30px_-10px_rgba(91,33,246,0.58)] hover:brightness-105 transition-all"
          >
            <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Open Seller Dashboard</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      ) : user.role === 'admin' ? (
        /* Admin State */
        <div className="space-y-4 py-2">
          <h2 className="font-display text-[1.5rem] leading-[1.15] font-bold tracking-[-0.025em] text-[#0A0D14]">
            Administrator Account
          </h2>
          <p className="text-[13.5px] text-[#434B61] leading-relaxed">
            You are signed in as an administrator. Review pending seller applications inside the Admin Console.
          </p>
          <Link
            to="/dashboard/admin/sellers"
            className="mt-2 inline-flex w-full h-11 items-center justify-center gap-2 px-5 text-[14px] font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] rounded-xl shadow-[0_14px_30px_-10px_rgba(91,33,246,0.58)] hover:brightness-105 transition-all"
          >
            <span>Review Seller Applications</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      ) : app && app.status === 'pending' ? (
        /* Pending Application State */
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[1.45rem] font-bold tracking-[-0.025em] text-[#0A0D14]">
              Application Under Review
            </h2>
            <StatusText status="pending" />
          </div>
          <p className="text-[13px] text-[#434B61] leading-relaxed">
            Submitted on {formatDate(app.submittedAt)}. An administrator will review your store details shortly. Once approved, your account upgrades to Seller automatically.
          </p>
          <dl className="pt-3.5 border-t border-[#EBEEF7] space-y-2.5 text-[13px]">
            <div>
              <dt className="text-[11.5px] text-[#64748B]">Store Name</dt>
              <dd className="text-[#0A0D14] font-semibold mt-0.5">{app.storeName}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-[#64748B]">Specialty</dt>
              <dd className="text-[#0A0D14] mt-0.5">{app.specialty}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-[#64748B]">Description</dt>
              <dd className="text-[#434B61] mt-0.5 leading-relaxed">{app.storeDescription}</dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={() => void refreshAuth().then(() => toast.info('Application status refreshed.'))}
            className="w-full h-10 px-4 text-[13px] font-semibold text-[#0F172A] bg-white border border-[#D8DEED] rounded-xl hover:bg-[#F8F9FE] hover:border-[#6366F1]/60 transition-colors"
          >
            Refresh Status
          </button>
        </div>
      ) : (
        /* Buyer — Seller Application Form */
        <form onSubmit={handleApplicationSubmit} className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[1.45rem] leading-[1.15] font-bold tracking-[-0.025em] text-[#0A0D14]">
                Seller Application
              </h2>
              <p className="text-[12px] text-[#525B76] mt-0.5">
                Tell us about the digital products you plan to publish.
              </p>
            </div>
            {app?.status === 'rejected' && <StatusText status="rejected" />}
          </div>

          {app?.status === 'rejected' && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[12px] text-[#991B1B]">
              <strong>Previous application rejected:</strong>{' '}
              {app.rejectionReason || 'No reason provided.'} Revise your details and resubmit.
            </div>
          )}

          <div>
            <label htmlFor="seller-store-name" className="block text-[12px] font-semibold text-[#0F172A] mb-1">
              Store Name *
            </label>
            <input
              id="seller-store-name"
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Northwind Digital Studio"
              className="w-full h-10.5 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl px-3.5 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
            />
          </div>

          <div>
            <label htmlFor="seller-specialty" className="block text-[12px] font-semibold text-[#0F172A] mb-1">
              Primary Asset Specialty *
            </label>
            <select
              id="seller-specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full h-10.5 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl px-3.5 text-[13.5px] text-[#0A0D14] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
            >
              <option>UI Kits &amp; Design Systems</option>
              <option>Website Templates</option>
              <option>Source Code &amp; Starters</option>
              <option>Graphics &amp; Icons</option>
              <option>E-Books &amp; Guides</option>
              <option>Presentations &amp; Branding</option>
            </select>
          </div>

          <div>
            <label htmlFor="seller-portfolio" className="block text-[12px] font-semibold text-[#0F172A] mb-1">
              Portfolio or Website URL <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              id="seller-portfolio"
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://yourstudio.com"
              className="w-full h-10.5 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl px-3.5 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
            />
          </div>

          <div>
            <label htmlFor="seller-store-desc" className="block text-[12px] font-semibold text-[#0F172A] mb-1">
              Store Description *
            </label>
            <textarea
              id="seller-store-desc"
              rows={3}
              required
              value={storeDescription}
              onChange={(e) => setStoreDescription(e.target.value)}
              placeholder="Describe the types of digital products you plan to publish and your quality standards..."
              className="w-full bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl px-3.5 py-2.5 text-[13px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 px-5 inline-flex items-center justify-center gap-2 text-[14px] font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] rounded-xl shadow-[0_14px_30px_-10px_rgba(91,33,246,0.58)] hover:brightness-105 hover:-translate-y-[1px] active:translate-y-0 disabled:opacity-60 transition-all"
          >
            <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
            {!submitting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
          </button>
        </form>
      )}
    </AuthShowcaseShell>
  );
}
