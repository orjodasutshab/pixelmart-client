import React, { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthShowcaseShell } from '../components/AuthShowcaseShell';
import { BrandMark } from '../components/BrandMark';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { useApp } from '../context/AppContext';
import { apiRequest, getDashboardPath, getSafeRedirectPath } from '../lib/api';
import type { PublicUser } from '../types';

export function LoginPage() {
  const { user, authLoading, setSession } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const routeState =
    (location.state as { from?: string; error?: string; notice?: string } | null) || null;
  const intended = routeState?.from || '';
  const notice = routeState?.notice || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(routeState?.error || '');

  useEffect(() => {
    if (!authLoading && user) {
      const target = getSafeRedirectPath(intended, getDashboardPath(user.role));
      navigate(target, { replace: true });
    }
  }, [authLoading, user, intended, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      setSession(res.user, res.token);
      toast.success(`Welcome back, ${res.user.name}.`);
      const target = getSafeRedirectPath(intended, getDashboardPath(res.user.role));
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShowcaseShell
      cardClassName="max-w-full md:max-w-[436px]"
      desktopCardClassName="lg:max-w-[428px]"
      cardPaddingClassName="p-5 sm:p-7 lg:p-7 xl:p-8"
    >
      <div className="flex justify-center">
        <BrandMark />
      </div>

      <h2 className="mt-3 sm:mt-3.5 text-center font-display text-[1.52rem] sm:text-[1.68rem] xl:text-[1.82rem] leading-[1.14] font-bold tracking-[-0.025em] text-[#0A0D14]">
        Sign in to PixelMart
      </h2>
      <p className="mt-1.5 text-center text-[12.5px] sm:text-[13px] text-[#525B76] leading-snug max-w-[33ch] mx-auto">
        Access your purchases, downloads, creator studio, or administration console.
      </p>

      {notice && !error && (
        <div className="mt-3.5 p-2.5 bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl text-[12.5px] font-medium text-[#4C1D95] text-center">
          {notice}
        </div>
      )}

      {error && (
        <div className="mt-3.5 p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[12.5px] text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="mt-4 sm:mt-5">
        <GoogleSignInButton
          intended={intended}
          onError={setError}
          className="w-full h-11 px-4 text-[13.5px] font-semibold text-[#0F172A] bg-white border border-[#D8DEED] rounded-xl shadow-[0_2px_10px_-6px_rgba(15,23,42,0.12)] hover:bg-[#F8F9FE] hover:border-[#BCC6E0] active:scale-[0.99] disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2.5"
        />
      </div>

      <div className="my-3.5 sm:my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E4E8F2]" />
        <span className="text-[11.5px] font-medium text-[#525B76] whitespace-nowrap">
          or sign in with email
        </span>
        <div className="h-px flex-1 bg-[#E4E8F2]" />
      </div>

      <form onSubmit={handleLogin} className="space-y-3.5">
        <div>
          <label
            htmlFor="login-email"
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
              id="login-email"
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
            htmlFor="login-password"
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
              id="login-password"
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
          disabled={submitting}
          className="mt-1.5 w-full h-11 px-5 inline-flex items-center justify-center gap-2 text-[14px] font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] rounded-xl shadow-[0_14px_30px_-10px_rgba(91,33,246,0.58)] hover:brightness-105 hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.99] disabled:opacity-60 transition-all"
        >
          <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          {!submitting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
        </button>
      </form>

      <p className="mt-4 text-center text-[11.5px] text-[#64748B] leading-relaxed">
        By signing in, you agree to our{' '}
        <Link to="/terms" className="text-[#4F46E5] hover:underline font-medium">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="text-[#4F46E5] hover:underline font-medium">
          Privacy Policy
        </Link>
        .
      </p>

      <p className="mt-3 text-center text-[12.5px] text-[#434B61]">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          state={intended ? { from: intended } : undefined}
          className="font-semibold text-[#5B21F6] hover:text-[#2563EB] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthShowcaseShell>
  );
}
